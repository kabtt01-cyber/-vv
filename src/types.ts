export type UserRole = 'super_admin' | 'cashier';

export interface Profile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  created_at?: string;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  created_at?: string;
}

export interface Supplier {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  created_at?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  loyalty_points?: number;
  created_at?: string;
}

export interface Warehouse {
  id: string;
  name: string;
  location?: string;
  manager?: string;
  created_at?: string;
}

export interface Product {
  id: string;
  image_url?: string;
  name: string;
  code: string;
  barcode?: string;
  category_id?: string;
  unit: string; // e.g., 'قطعة', 'كيلو', 'لتر'
  supplier_id?: string;
  purchase_price: number;
  selling_price: number;
  stock_quantity: number;
  min_stock: number;
  tax_rate: number; // percentage
  discount_rate: number; // percentage
  description?: string;
  status: 'نشط' | 'موقف';
  warehouse_id?: string;
  created_at?: string;
}

export interface Sale {
  id: string;
  cashier_id: string;
  cashier_name?: string;
  customer_id?: string;
  customer_name?: string;
  subtotal: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  payment_method: string;
  received_amount: number;
  change_amount: number;
  created_at: string;
}

export interface SaleItem {
  id: string;
  sale_id: string;
  product_id: string;
  product_name?: string;
  quantity: number;
  unit_price: number;
  tax_rate: number;
  discount_rate: number;
  total_price: number;
}

export interface Purchase {
  id: string;
  supplier_id: string;
  supplier_name?: string;
  warehouse_id: string;
  warehouse_name?: string;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  status: 'مسودة' | 'مكتمل' | 'ملغي';
  created_at: string;
}

export interface PurchaseItem {
  id: string;
  purchase_id: string;
  product_id: string;
  product_name?: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export interface Return {
  id: string;
  sale_id: string;
  reason: string;
  refund_amount: number;
  created_at: string;
}

export interface Tax {
  id: string;
  name: string;
  rate: number; // percentage
  active: boolean;
  created_at?: string;
}

export interface Discount {
  id: string;
  name: string;
  rate: number;
  type: 'percentage' | 'fixed';
  active: boolean;
  created_at?: string;
}

export interface PaymentMethod {
  id: string;
  name: string;
  active: boolean;
  created_at?: string;
}

export interface POSSettings {
  id: string;
  store_name: string;
  store_phone?: string;
  store_address?: string;
  currency: string; // e.g., 'SAR', 'AED', 'EGP'
  tax_number?: string;
  receipt_footer?: string;
  created_at?: string;
}

export interface DBConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
}
