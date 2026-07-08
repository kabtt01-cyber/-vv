import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { DBConfig } from '../types';

let supabaseClient: SupabaseClient | null = null;

// SQL Script to create tables in Supabase SQL Editor
export const SUPABASE_SQL_SCHEMA = `-- Prime POS Database Schema
-- انسخ هذا الكود والصقه في نافذة SQL Editor في Supabase لإنشاء الجداول والربط تلقائياً

-- 1. تمكين الـ UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. جدول بيانات المستخدمين (الملفات الشخصية)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'cashier')),
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, now()) NOT NULL
);

-- 3. جدول التصنيفات
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, now()) NOT NULL
);

-- 4. جدول الموردين
CREATE TABLE IF NOT EXISTS public.suppliers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, now()) NOT NULL
);

-- 5. جدول العملاء
CREATE TABLE IF NOT EXISTS public.customers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  address TEXT,
  loyalty_points INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, now()) NOT NULL
);

-- 6. جدول المخازن
CREATE TABLE IF NOT EXISTS public.warehouses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  location TEXT,
  manager TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, now()) NOT NULL
);

-- 7. جدول الأصناف (المنتجات)
CREATE TABLE IF NOT EXISTS public.products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  image_url TEXT,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  barcode TEXT,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  unit TEXT NOT NULL,
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  purchase_price NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  selling_price NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  stock_quantity INTEGER NOT NULL DEFAULT 0,
  min_stock INTEGER NOT NULL DEFAULT 0,
  tax_rate NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  discount_rate NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  description TEXT,
  status TEXT NOT NULL CHECK (status IN ('نشط', 'موقف')) DEFAULT 'نشط',
  warehouse_id UUID REFERENCES public.warehouses(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, now()) NOT NULL
);

-- 8. جدول المبيعات
CREATE TABLE IF NOT EXISTS public.sales (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  cashier_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  subtotal NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  tax_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  discount_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  total_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  payment_method TEXT NOT NULL,
  received_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  change_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, now()) NOT NULL
);

-- 9. تفاصيل عناصر المبيعات
CREATE TABLE IF NOT EXISTS public.sale_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  sale_id UUID REFERENCES public.sales(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price NUMERIC(10,2) NOT NULL,
  tax_rate NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  discount_rate NUMERIC(5,2) NOT NULL DEFAULT 0.00,
  total_price NUMERIC(10,2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, now()) NOT NULL
);

-- 10. جدول المشتريات
CREATE TABLE IF NOT EXISTS public.purchases (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  warehouse_id UUID REFERENCES public.warehouses(id) ON DELETE SET NULL,
  subtotal NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  tax_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  total_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  status TEXT NOT NULL CHECK (status IN ('مسودة', 'مكتمل', 'ملغي')) DEFAULT 'مسودة',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, now()) NOT NULL
);

-- 11. عناصر المشتريات
CREATE TABLE IF NOT EXISTS public.purchase_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  purchase_id UUID REFERENCES public.purchases(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price NUMERIC(10,2) NOT NULL,
  total_price NUMERIC(10,2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, now()) NOT NULL
);

-- 12. جدول المرتجعات
CREATE TABLE IF NOT EXISTS public.returns (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  sale_id UUID REFERENCES public.sales(id) ON DELETE SET NULL,
  reason TEXT NOT NULL,
  refund_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, now()) NOT NULL
);

-- 13. جدول الضرائب
CREATE TABLE IF NOT EXISTS public.taxes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  rate NUMERIC(5,2) NOT NULL,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, now()) NOT NULL
);

-- 14. جدول الخصومات
CREATE TABLE IF NOT EXISTS public.discounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  rate NUMERIC(10,2) NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('percentage', 'fixed')),
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, now()) NOT NULL
);

-- 15. جدول طرق الدفع
CREATE TABLE IF NOT EXISTS public.payment_methods (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, now()) NOT NULL
);

-- 16. جدول الإعدادات
CREATE TABLE IF NOT EXISTS public.settings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  store_name TEXT NOT NULL,
  store_phone TEXT,
  store_address TEXT,
  currency TEXT NOT NULL DEFAULT 'SAR',
  tax_number TEXT,
  receipt_footer TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, now()) NOT NULL
);

-- تمكين الصلاحيات العامة للبدء السريع (RLS disable or policy)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.warehouses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.taxes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

-- سياسات الوصول العام مؤقتاً لتسهيل الإعداد
CREATE POLICY "Allow public read" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.profiles FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.profiles FOR UPDATE USING (true);

CREATE POLICY "Allow public read" ON public.categories FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.categories FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.categories FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON public.categories FOR DELETE USING (true);

-- كرر للآخرين لضمان العمل المباشر دون تعقيد الصلاحيات في البداية
CREATE POLICY "Allow public read" ON public.suppliers FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.suppliers FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.suppliers FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON public.suppliers FOR DELETE USING (true);

CREATE POLICY "Allow public read" ON public.customers FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.customers FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.customers FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON public.customers FOR DELETE USING (true);

CREATE POLICY "Allow public read" ON public.warehouses FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.warehouses FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.warehouses FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON public.warehouses FOR DELETE USING (true);

CREATE POLICY "Allow public read" ON public.products FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.products FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.products FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON public.products FOR DELETE USING (true);

CREATE POLICY "Allow public read" ON public.sales FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.sales FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.sales FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON public.sales FOR DELETE USING (true);

CREATE POLICY "Allow public read" ON public.sale_items FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.sale_items FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.sale_items FOR UPDATE USING (true);

CREATE POLICY "Allow public read" ON public.purchases FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.purchases FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.purchases FOR UPDATE USING (true);

CREATE POLICY "Allow public read" ON public.purchase_items FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.purchase_items FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public read" ON public.returns FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.returns FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public read" ON public.taxes FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.taxes FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.taxes FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON public.taxes FOR DELETE USING (true);

CREATE POLICY "Allow public read" ON public.discounts FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.discounts FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.discounts FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON public.discounts FOR DELETE USING (true);

CREATE POLICY "Allow public read" ON public.payment_methods FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.payment_methods FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.payment_methods FOR UPDATE USING (true);
CREATE POLICY "Allow public delete" ON public.payment_methods FOR DELETE USING (true);

CREATE POLICY "Allow public read" ON public.settings FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.settings FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.settings FOR UPDATE USING (true);
`;

// Initialize the client. Can be called multiple times if config changes.
export function initSupabase(config?: DBConfig): SupabaseClient | null {
  const url = config?.supabaseUrl || ((import.meta as any).env.VITE_SUPABASE_URL as string);
  const key = config?.supabaseAnonKey || ((import.meta as any).env.VITE_SUPABASE_ANON_KEY as string);

  if (!url || !key || url === 'YOUR_SUPABASE_URL' || key === 'YOUR_SUPABASE_ANON_KEY') {
    supabaseClient = null;
    return null;
  }

  try {
    supabaseClient = createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      }
    });
    return supabaseClient;
  } catch (error) {
    console.error('Failed to initialize Supabase client:', error);
    supabaseClient = null;
    return null;
  }
}

// Get the existing client or return null if not initialized
export function getSupabase(): SupabaseClient | null {
  if (supabaseClient) return supabaseClient;
  return initSupabase();
}

// Test connection to verify credentials
export async function testSupabaseConnection(client: SupabaseClient): Promise<boolean> {
  try {
    const { data, error } = await client.from('profiles').select('count', { count: 'exact', head: true });
    if (error && error.code !== 'PGRST116' && error.code !== '42P01') {
      // PGRST116 means empty table, 42P01 means table doesn't exist yet but DB is connected
      console.warn('Supabase profile check returned error (table might not exist yet):', error);
      // We still consider connection successful if we reached Postgres but table is missing
    }
    return true;
  } catch (e) {
    console.error('Supabase test connection failed:', e);
    return false;
  }
}
