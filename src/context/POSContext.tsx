import React, { createContext, useContext, useState, useEffect } from 'react';
import { SupabaseClient } from '@supabase/supabase-js';
import { getSupabase, initSupabase, testSupabaseConnection } from '../lib/supabase';
import {
  Profile,
  Category,
  Supplier,
  Customer,
  Warehouse,
  Product,
  Sale,
  SaleItem,
  Purchase,
  PurchaseItem,
  Return,
  Tax,
  Discount,
  PaymentMethod,
  POSSettings,
  DBConfig,
  UserRole
} from '../types';

interface POSContextType {
  // DB configuration & status
  dbConfig: DBConfig | null;
  isConnected: boolean;
  isSupabaseLoading: boolean;
  setDBConfig: (config: DBConfig | null) => Promise<boolean>;
  disconnectDB: () => void;

  // Authentication
  currentUser: Profile | null;
  setCurrentUser: (user: Profile | null) => void;
  login: (email: string, role: UserRole) => Promise<boolean>;
  signup: (name: string, email: string, role: UserRole) => Promise<boolean>;
  logout: () => void;

  // Data collections
  profiles: Profile[];
  categories: Category[];
  suppliers: Supplier[];
  customers: Customer[];
  warehouses: Warehouse[];
  products: Product[];
  sales: Sale[];
  saleItems: SaleItem[];
  purchases: Purchase[];
  purchaseItems: PurchaseItem[];
  returns: Return[];
  taxes: Tax[];
  discounts: Discount[];
  paymentMethods: PaymentMethod[];
  settings: POSSettings;

  // CRUD functions for Profiles/Users
  fetchProfiles: () => Promise<void>;
  addProfile: (profile: Omit<Profile, 'id'>) => Promise<boolean>;
  updateProfile: (id: string, updates: Partial<Profile>) => Promise<boolean>;

  // CRUD functions for Categories
  fetchCategories: () => Promise<void>;
  addCategory: (category: Omit<Category, 'id'>) => Promise<boolean>;
  updateCategory: (id: string, updates: Partial<Category>) => Promise<boolean>;
  deleteCategory: (id: string) => Promise<boolean>;

  // CRUD functions for Suppliers
  fetchSuppliers: () => Promise<void>;
  addSupplier: (supplier: Omit<Supplier, 'id'>) => Promise<boolean>;
  updateSupplier: (id: string, updates: Partial<Supplier>) => Promise<boolean>;
  deleteSupplier: (id: string) => Promise<boolean>;

  // CRUD functions for Customers
  fetchCustomers: () => Promise<void>;
  addCustomer: (customer: Omit<Customer, 'id'>) => Promise<boolean>;
  updateCustomer: (id: string, updates: Partial<Customer>) => Promise<boolean>;
  deleteCustomer: (id: string) => Promise<boolean>;

  // CRUD functions for Warehouses
  fetchWarehouses: () => Promise<void>;
  addWarehouse: (warehouse: Omit<Warehouse, 'id'>) => Promise<boolean>;
  updateWarehouse: (id: string, updates: Partial<Warehouse>) => Promise<boolean>;
  deleteWarehouse: (id: string) => Promise<boolean>;

  // CRUD functions for Products
  fetchProducts: () => Promise<void>;
  addProduct: (product: Omit<Product, 'id'>) => Promise<boolean>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<boolean>;
  deleteProduct: (id: string) => Promise<boolean>;

  // CRUD functions for Sales
  fetchSales: () => Promise<void>;
  addSale: (sale: Omit<Sale, 'id' | 'created_at'>, items: Omit<SaleItem, 'id' | 'sale_id'>[]) => Promise<boolean>;

  // CRUD functions for Purchases
  fetchPurchases: () => Promise<void>;
  addPurchase: (purchase: Omit<Purchase, 'id' | 'created_at'>, items: Omit<PurchaseItem, 'id' | 'purchase_id'>[]) => Promise<boolean>;
  updatePurchaseStatus: (id: string, status: 'مسودة' | 'مكتمل' | 'ملغي') => Promise<boolean>;

  // CRUD functions for Returns
  fetchReturns: () => Promise<void>;
  addReturn: (saleId: string, reason: string, refundAmount: number) => Promise<boolean>;

  // CRUD for Taxes
  fetchTaxes: () => Promise<void>;
  addTax: (tax: Omit<Tax, 'id'>) => Promise<boolean>;
  updateTax: (id: string, updates: Partial<Tax>) => Promise<boolean>;
  deleteTax: (id: string) => Promise<boolean>;

  // CRUD for Discounts
  fetchDiscounts: () => Promise<void>;
  addDiscount: (discount: Omit<Discount, 'id'>) => Promise<boolean>;
  updateDiscount: (id: string, updates: Partial<Discount>) => Promise<boolean>;
  deleteDiscount: (id: string) => Promise<boolean>;

  // CRUD for Payment Methods
  fetchPaymentMethods: () => Promise<void>;
  addPaymentMethod: (method: Omit<PaymentMethod, 'id'>) => Promise<boolean>;
  updatePaymentMethod: (id: string, updates: Partial<PaymentMethod>) => Promise<boolean>;
  deletePaymentMethod: (id: string) => Promise<boolean>;

  // Settings
  fetchSettings: () => Promise<void>;
  updateSettings: (updates: Partial<POSSettings>) => Promise<boolean>;
}

const POSContext = createContext<POSContextType | undefined>(undefined);

const defaultSettings: POSSettings = {
  id: 'default',
  store_name: 'برايم POS',
  store_phone: '',
  store_address: '',
  currency: 'SAR',
  tax_number: '',
  receipt_footer: 'شكراً لزيارتكم!'
};

export const POSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // DB Config
  const [dbConfig, setConfigState] = useState<DBConfig | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isSupabaseLoading, setIsSupabaseLoading] = useState<boolean>(false);

  // Authentication
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);

  // In-memory collections (will start completely empty)
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [saleItems, setSaleItems] = useState<SaleItem[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [purchaseItems, setPurchaseItems] = useState<PurchaseItem[]>([]);
  const [returns, setReturns] = useState<Return[]>([]);
  const [taxes, setTaxes] = useState<Tax[]>([]);
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [settings, setSettings] = useState<POSSettings>(defaultSettings);

  // Check sessionStorage on mount (this does not violate the localStorage ban and helps with active session development refresh)
  useEffect(() => {
    const savedUrl = sessionStorage.getItem('SUPABASE_URL');
    const savedKey = sessionStorage.getItem('SUPABASE_KEY');
    
    // Also try environment variables
    const envUrl = (import.meta as any).env.VITE_SUPABASE_URL;
    const envKey = (import.meta as any).env.VITE_SUPABASE_ANON_KEY;

    const finalUrl = savedUrl || envUrl;
    const finalKey = savedKey || envKey;

    if (finalUrl && finalKey && finalUrl !== 'YOUR_SUPABASE_URL' && finalKey !== 'YOUR_SUPABASE_ANON_KEY') {
      const configObj = { supabaseUrl: finalUrl, supabaseAnonKey: finalKey };
      setConfigState(configObj);
      connectToSupabase(configObj);
    } else {
      // Setup some default settings and structure, starting blank for data
      setSettings(defaultSettings);
    }

    // Try to load any logged in user from sessionStorage
    const savedUser = sessionStorage.getItem('CURRENT_USER');
    if (savedUser) {
      try {
        setCurrentUser(JSON.parse(savedUser));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  const connectToSupabase = async (config: DBConfig): Promise<boolean> => {
    setIsSupabaseLoading(true);
    const client = initSupabase(config);
    if (!client) {
      setIsConnected(false);
      setIsSupabaseLoading(false);
      return false;
    }

    const connected = await testSupabaseConnection(client);
    setIsConnected(connected);
    setIsSupabaseLoading(false);

    if (connected) {
      // Load all data from Supabase
      await fetchAllData(client);
    }
    return connected;
  };

  const fetchAllData = async (client: SupabaseClient) => {
    try {
      // Helper to handle table fetches and avoid crashes if tables don't exist yet
      const fetchTable = async (tableName: string) => {
        const { data, error } = await client.from(tableName).select('*');
        if (error) {
          console.warn(`Could not fetch from table ${tableName}. You might need to execute the SQL Schema in your Supabase SQL Editor. Error:`, error.message);
          return null;
        }
        return data;
      };

      const profilesData = await fetchTable('profiles');
      if (profilesData) setProfiles(profilesData);

      const categoriesData = await fetchTable('categories');
      if (categoriesData) setCategories(categoriesData);

      const suppliersData = await fetchTable('suppliers');
      if (suppliersData) setSuppliers(suppliersData);

      const customersData = await fetchTable('customers');
      if (customersData) setCustomers(customersData);

      const warehousesData = await fetchTable('warehouses');
      if (warehousesData) setWarehouses(warehousesData);

      const productsData = await fetchTable('products');
      if (productsData) setProducts(productsData);

      const salesData = await fetchTable('sales');
      if (salesData) setSales(salesData);

      const saleItemsData = await fetchTable('sale_items');
      if (saleItemsData) setSaleItems(saleItemsData);

      const purchasesData = await fetchTable('purchases');
      if (purchasesData) setPurchases(purchasesData);

      const purchaseItemsData = await fetchTable('purchase_items');
      if (purchaseItemsData) setPurchaseItems(purchaseItemsData);

      const returnsData = await fetchTable('returns');
      if (returnsData) setReturns(returnsData);

      const taxesData = await fetchTable('taxes');
      if (taxesData) setTaxes(taxesData);

      const discountsData = await fetchTable('discounts');
      if (discountsData) setDiscounts(discountsData);

      const paymentMethodsData = await fetchTable('payment_methods');
      if (paymentMethodsData) setPaymentMethods(paymentMethodsData);

      const settingsData = await fetchTable('settings');
      if (settingsData && settingsData.length > 0) {
        setSettings(settingsData[0]);
      } else {
        // Create initial settings record in Supabase
        const { data } = await client.from('settings').insert([defaultSettings]).select();
        if (data && data.length > 0) setSettings(data[0]);
      }
    } catch (e) {
      console.error('Error fetching data from Supabase:', e);
    }
  };

  const setDBConfig = async (config: DBConfig | null): Promise<boolean> => {
    if (!config) {
      disconnectDB();
      return true;
    }

    const success = await connectToSupabase(config);
    if (success) {
      setConfigState(config);
      sessionStorage.setItem('SUPABASE_URL', config.supabaseUrl);
      sessionStorage.setItem('SUPABASE_KEY', config.supabaseAnonKey);
    }
    return success;
  };

  const disconnectDB = () => {
    setConfigState(null);
    setIsConnected(false);
    sessionStorage.removeItem('SUPABASE_URL');
    sessionStorage.removeItem('SUPABASE_KEY');
    
    // Keep data empty
    setProfiles([]);
    setCategories([]);
    setSuppliers([]);
    setCustomers([]);
    setWarehouses([]);
    setProducts([]);
    setSales([]);
    setSaleItems([]);
    setPurchases([]);
    setPurchaseItems([]);
    setReturns([]);
    setTaxes([]);
    setDiscounts([]);
    setPaymentMethods([]);
    setSettings(defaultSettings);
  };

  // Authentication & Super Admin creation
  const login = async (email: string, role: UserRole): Promise<boolean> => {
    // If Supabase is connected, check real profiles or register first Super Admin
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        // Authenticate by searching profiles
        const { data, error } = await client.from('profiles').select('*').eq('email', email.trim()).eq('role', role).maybeSingle();
        if (data && data.active) {
          setCurrentUser(data);
          sessionStorage.setItem('CURRENT_USER', JSON.stringify(data));
          return true;
        }
        
        // If no super_admin exists in profiles yet, let's auto-register them for convenience
        const { data: countData } = await client.from('profiles').select('id');
        if (!countData || countData.length === 0) {
          // Empty profiles, so let's allow creating this user as Super Admin directly
          const newUserId = crypto.randomUUID();
          const newProfile: Profile = {
            id: newUserId,
            name: email.split('@')[0] || 'المدير العام',
            email: email.trim(),
            role: 'super_admin',
            active: true
          };
          const { error: insertError } = await client.from('profiles').insert([newProfile]);
          if (!insertError) {
            setProfiles(prev => [...prev, newProfile]);
            setCurrentUser(newProfile);
            sessionStorage.setItem('CURRENT_USER', JSON.stringify(newProfile));
            return true;
          }
        }
        return false;
      }
    }

    // In-memory mode (if Supabase is not connected, we support memory mode for demonstration/review)
    // Find in memory
    const existing = profiles.find(p => p.email === email.trim() && p.role === role);
    if (existing) {
      if (!existing.active) return false;
      setCurrentUser(existing);
      sessionStorage.setItem('CURRENT_USER', JSON.stringify(existing));
      return true;
    } else {
      // If no users at all, let the first user sign in as Super Admin instantly
      if (profiles.length === 0 && role === 'super_admin') {
        const adminUser: Profile = {
          id: 'admin-uuid',
          name: 'المدير العام',
          email: email.trim(),
          role: 'super_admin',
          active: true
        };
        setProfiles([adminUser]);
        setCurrentUser(adminUser);
        sessionStorage.setItem('CURRENT_USER', JSON.stringify(adminUser));
        return true;
      }
    }
    return false;
  };

  const signup = async (name: string, email: string, role: UserRole): Promise<boolean> => {
    const newProfile: Profile = {
      id: crypto.randomUUID(),
      name,
      email: email.trim(),
      role,
      active: true
    };

    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('profiles').insert([newProfile]);
        if (error) {
          console.error(error);
          return false;
        }
        await fetchProfiles();
        return true;
      }
    }

    // In-memory
    setProfiles(prev => [...prev, newProfile]);
    return true;
  };

  const logout = () => {
    setCurrentUser(null);
    sessionStorage.removeItem('CURRENT_USER');
  };

  // Profiles
  const fetchProfiles = async () => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { data } = await client.from('profiles').select('*');
        if (data) setProfiles(data);
      }
    }
  };

  const addProfile = async (profile: Omit<Profile, 'id'>): Promise<boolean> => {
    const newRecord: Profile = {
      ...profile,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString()
    };

    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('profiles').insert([newRecord]);
        if (error) return false;
        await fetchProfiles();
        return true;
      }
    }

    setProfiles(prev => [...prev, newRecord]);
    return true;
  };

  const updateProfile = async (id: string, updates: Partial<Profile>): Promise<boolean> => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('profiles').update(updates).eq('id', id);
        if (error) return false;
        await fetchProfiles();
        return true;
      }
    }

    setProfiles(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
    if (currentUser?.id === id) {
      const updatedUser = { ...currentUser, ...updates };
      setCurrentUser(updatedUser);
      sessionStorage.setItem('CURRENT_USER', JSON.stringify(updatedUser));
    }
    return true;
  };

  // Categories
  const fetchCategories = async () => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { data } = await client.from('categories').select('*');
        if (data) setCategories(data);
      }
    }
  };

  const addCategory = async (category: Omit<Category, 'id'>): Promise<boolean> => {
    const newRecord: Category = {
      ...category,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString()
    };

    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('categories').insert([newRecord]);
        if (error) return false;
        await fetchCategories();
        return true;
      }
    }

    setCategories(prev => [...prev, newRecord]);
    return true;
  };

  const updateCategory = async (id: string, updates: Partial<Category>): Promise<boolean> => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('categories').update(updates).eq('id', id);
        if (error) return false;
        await fetchCategories();
        return true;
      }
    }

    setCategories(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
    return true;
  };

  const deleteCategory = async (id: string): Promise<boolean> => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('categories').delete().eq('id', id);
        if (error) return false;
        await fetchCategories();
        return true;
      }
    }

    setCategories(prev => prev.filter(c => c.id !== id));
    return true;
  };

  // Suppliers
  const fetchSuppliers = async () => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { data } = await client.from('suppliers').select('*');
        if (data) setSuppliers(data);
      }
    }
  };

  const addSupplier = async (supplier: Omit<Supplier, 'id'>): Promise<boolean> => {
    const newRecord: Supplier = {
      ...supplier,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString()
    };

    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('suppliers').insert([newRecord]);
        if (error) return false;
        await fetchSuppliers();
        return true;
      }
    }

    setSuppliers(prev => [...prev, newRecord]);
    return true;
  };

  const updateSupplier = async (id: string, updates: Partial<Supplier>): Promise<boolean> => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('suppliers').update(updates).eq('id', id);
        if (error) return false;
        await fetchSuppliers();
        return true;
      }
    }

    setSuppliers(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
    return true;
  };

  const deleteSupplier = async (id: string): Promise<boolean> => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('suppliers').delete().eq('id', id);
        if (error) return false;
        await fetchSuppliers();
        return true;
      }
    }

    setSuppliers(prev => prev.filter(s => s.id !== id));
    return true;
  };

  // Customers
  const fetchCustomers = async () => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { data } = await client.from('customers').select('*');
        if (data) setCustomers(data);
      }
    }
  };

  const addCustomer = async (customer: Omit<Customer, 'id'>): Promise<boolean> => {
    const newRecord: Customer = {
      ...customer,
      id: crypto.randomUUID(),
      loyalty_points: customer.loyalty_points || 0,
      created_at: new Date().toISOString()
    };

    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('customers').insert([newRecord]);
        if (error) return false;
        await fetchCustomers();
        return true;
      }
    }

    setCustomers(prev => [...prev, newRecord]);
    return true;
  };

  const updateCustomer = async (id: string, updates: Partial<Customer>): Promise<boolean> => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('customers').update(updates).eq('id', id);
        if (error) return false;
        await fetchCustomers();
        return true;
      }
    }

    setCustomers(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
    return true;
  };

  const deleteCustomer = async (id: string): Promise<boolean> => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('customers').delete().eq('id', id);
        if (error) return false;
        await fetchCustomers();
        return true;
      }
    }

    setCustomers(prev => prev.filter(c => c.id !== id));
    return true;
  };

  // Warehouses
  const fetchWarehouses = async () => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { data } = await client.from('warehouses').select('*');
        if (data) setWarehouses(data);
      }
    }
  };

  const addWarehouse = async (warehouse: Omit<Warehouse, 'id'>): Promise<boolean> => {
    const newRecord: Warehouse = {
      ...warehouse,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString()
    };

    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('warehouses').insert([newRecord]);
        if (error) return false;
        await fetchWarehouses();
        return true;
      }
    }

    setWarehouses(prev => [...prev, newRecord]);
    return true;
  };

  const updateWarehouse = async (id: string, updates: Partial<Warehouse>): Promise<boolean> => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('warehouses').update(updates).eq('id', id);
        if (error) return false;
        await fetchWarehouses();
        return true;
      }
    }

    setWarehouses(prev => prev.map(w => w.id === id ? { ...w, ...updates } : w));
    return true;
  };

  const deleteWarehouse = async (id: string): Promise<boolean> => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('warehouses').delete().eq('id', id);
        if (error) return false;
        await fetchWarehouses();
        return true;
      }
    }

    setWarehouses(prev => prev.filter(w => w.id !== id));
    return true;
  };

  // Products (الأصناف)
  const fetchProducts = async () => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { data } = await client.from('products').select('*');
        if (data) setProducts(data);
      }
    }
  };

  const addProduct = async (product: Omit<Product, 'id'>): Promise<boolean> => {
    const newRecord: Product = {
      ...product,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString()
    };

    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('products').insert([newRecord]);
        if (error) {
          console.error('Error inserting product:', error);
          return false;
        }
        await fetchProducts();
        return true;
      }
    }

    setProducts(prev => [...prev, newRecord]);
    return true;
  };

  const updateProduct = async (id: string, updates: Partial<Product>): Promise<boolean> => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('products').update(updates).eq('id', id);
        if (error) return false;
        await fetchProducts();
        return true;
      }
    }

    setProducts(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
    return true;
  };

  const deleteProduct = async (id: string): Promise<boolean> => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('products').delete().eq('id', id);
        if (error) return false;
        await fetchProducts();
        return true;
      }
    }

    setProducts(prev => prev.filter(p => p.id !== id));
    return true;
  };

  // Sales
  const fetchSales = async () => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { data: salesData } = await client.from('sales').select('*');
        const { data: itemsData } = await client.from('sale_items').select('*');
        if (salesData) setSales(salesData);
        if (itemsData) setSaleItems(itemsData);
      }
    }
  };

  const addSale = async (
    sale: Omit<Sale, 'id' | 'created_at'>,
    items: Omit<SaleItem, 'id' | 'sale_id'>[]
  ): Promise<boolean> => {
    const saleId = crypto.randomUUID();
    const timestamp = new Date().toISOString();
    
    const newSale: Sale = {
      ...sale,
      id: saleId,
      created_at: timestamp
    };

    const newSaleItems: SaleItem[] = items.map(item => ({
      ...item,
      id: crypto.randomUUID(),
      sale_id: saleId
    }));

    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error: saleError } = await client.from('sales').insert([newSale]);
        if (saleError) return false;
        
        const { error: itemsError } = await client.from('sale_items').insert(newSaleItems);
        if (itemsError) return false;

        // Deduct products inventory
        for (const item of items) {
          const prod = products.find(p => p.id === item.product_id);
          if (prod) {
            const updatedQty = Math.max(0, prod.stock_quantity - item.quantity);
            await client.from('products').update({ stock_quantity: updatedQty }).eq('id', prod.id);
          }
        }

        // Award customer loyalty points (e.g., 1 point per 10 currency units)
        if (sale.customer_id) {
          const cust = customers.find(c => c.id === sale.customer_id);
          if (cust) {
            const newPoints = (cust.loyalty_points || 0) + Math.floor(sale.total_amount / 10);
            await client.from('customers').update({ loyalty_points: newPoints }).eq('id', cust.id);
          }
        }

        await fetchSales();
        await fetchProducts();
        await fetchCustomers();
        return true;
      }
    }

    // In memory
    setSales(prev => [newSale, ...prev]);
    setSaleItems(prev => [...prev, ...newSaleItems]);

    // Update product stock in memory
    setProducts(prev => prev.map(p => {
      const item = items.find(i => i.product_id === p.id);
      if (item) {
        return { ...p, stock_quantity: Math.max(0, p.stock_quantity - item.quantity) };
      }
      return p;
    }));

    // Update customer loyalty points in memory
    if (sale.customer_id) {
      setCustomers(prev => prev.map(c => {
        if (c.id === sale.customer_id) {
          return { ...c, loyalty_points: (c.loyalty_points || 0) + Math.floor(sale.total_amount / 10) };
        }
        return c;
      }));
    }

    return true;
  };

  // Purchases
  const fetchPurchases = async () => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { data: purchasesData } = await client.from('purchases').select('*');
        const { data: itemsData } = await client.from('purchase_items').select('*');
        if (purchasesData) setPurchases(purchasesData);
        if (itemsData) setPurchaseItems(itemsData);
      }
    }
  };

  const addPurchase = async (
    purchase: Omit<Purchase, 'id' | 'created_at'>,
    items: Omit<PurchaseItem, 'id' | 'purchase_id'>[]
  ): Promise<boolean> => {
    const purchaseId = crypto.randomUUID();
    const timestamp = new Date().toISOString();

    const newPurchase: Purchase = {
      ...purchase,
      id: purchaseId,
      created_at: timestamp
    };

    const newItems: PurchaseItem[] = items.map(item => ({
      ...item,
      id: crypto.randomUUID(),
      purchase_id: purchaseId
    }));

    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error: pError } = await client.from('purchases').insert([newPurchase]);
        if (pError) return false;

        const { error: itemsError } = await client.from('purchase_items').insert(newItems);
        if (itemsError) return false;

        // If completed, add to product stock
        if (purchase.status === 'مكتمل') {
          for (const item of items) {
            const prod = products.find(p => p.id === item.product_id);
            if (prod) {
              const updatedQty = prod.stock_quantity + item.quantity;
              await client.from('products').update({ stock_quantity: updatedQty }).eq('id', prod.id);
            }
          }
        }

        await fetchPurchases();
        await fetchProducts();
        return true;
      }
    }

    setPurchases(prev => [newPurchase, ...prev]);
    setPurchaseItems(prev => [...prev, ...newItems]);

    if (purchase.status === 'مكتمل') {
      setProducts(prev => prev.map(p => {
        const item = items.find(i => i.product_id === p.id);
        if (item) {
          return { ...p, stock_quantity: p.stock_quantity + item.quantity };
        }
        return p;
      }));
    }

    return true;
  };

  const updatePurchaseStatus = async (id: string, status: 'مسودة' | 'مكتمل' | 'ملغي'): Promise<boolean> => {
    const oldPurchase = purchases.find(p => p.id === id);
    if (!oldPurchase) return false;

    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('purchases').update({ status }).eq('id', id);
        if (error) return false;

        // Stock effects
        if (oldPurchase.status !== 'مكتمل' && status === 'مكتمل') {
          const relatedItems = purchaseItems.filter(pi => pi.purchase_id === id);
          for (const item of relatedItems) {
            const prod = products.find(p => p.id === item.product_id);
            if (prod) {
              await client.from('products').update({ stock_quantity: prod.stock_quantity + item.quantity }).eq('id', prod.id);
            }
          }
        }

        await fetchPurchases();
        await fetchProducts();
        return true;
      }
    }

    setPurchases(prev => prev.map(p => p.id === id ? { ...p, status } : p));
    if (oldPurchase.status !== 'مكتمل' && status === 'مكتمل') {
      const relatedItems = purchaseItems.filter(pi => pi.purchase_id === id);
      setProducts(prev => prev.map(p => {
        const item = relatedItems.find(i => i.product_id === p.id);
        if (item) {
          return { ...p, stock_quantity: p.stock_quantity + item.quantity };
        }
        return p;
      }));
    }
    return true;
  };

  // Returns
  const fetchReturns = async () => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { data } = await client.from('returns').select('*');
        if (data) setReturns(data);
      }
    }
  };

  const addReturn = async (saleId: string, reason: string, refundAmount: number): Promise<boolean> => {
    const newRecord: Return = {
      id: crypto.randomUUID(),
      sale_id: saleId,
      reason,
      refund_amount: refundAmount,
      created_at: new Date().toISOString()
    };

    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('returns').insert([newRecord]);
        if (error) return false;

        // Return products in sale to stock
        const sItems = saleItems.filter(si => si.sale_id === saleId);
        for (const item of sItems) {
          const prod = products.find(p => p.id === item.product_id);
          if (prod) {
            await client.from('products').update({ stock_quantity: prod.stock_quantity + item.quantity }).eq('id', prod.id);
          }
        }

        await fetchReturns();
        await fetchProducts();
        return true;
      }
    }

    setReturns(prev => [newRecord, ...prev]);
    // Stock effects
    const sItems = saleItems.filter(si => si.sale_id === saleId);
    setProducts(prev => prev.map(p => {
      const item = sItems.find(i => i.product_id === p.id);
      if (item) {
        return { ...p, stock_quantity: p.stock_quantity + item.quantity };
      }
      return p;
    }));

    return true;
  };

  // Taxes
  const fetchTaxes = async () => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { data } = await client.from('taxes').select('*');
        if (data) setTaxes(data);
      }
    }
  };

  const addTax = async (tax: Omit<Tax, 'id'>): Promise<boolean> => {
    const newRecord: Tax = {
      ...tax,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString()
    };

    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('taxes').insert([newRecord]);
        if (error) return false;
        await fetchTaxes();
        return true;
      }
    }

    setTaxes(prev => [...prev, newRecord]);
    return true;
  };

  const updateTax = async (id: string, updates: Partial<Tax>): Promise<boolean> => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('taxes').update(updates).eq('id', id);
        if (error) return false;
        await fetchTaxes();
        return true;
      }
    }

    setTaxes(prev => prev.map(t => t.id === id ? { ...t, ...updates } : t));
    return true;
  };

  const deleteTax = async (id: string): Promise<boolean> => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('taxes').delete().eq('id', id);
        if (error) return false;
        await fetchTaxes();
        return true;
      }
    }

    setTaxes(prev => prev.filter(t => t.id !== id));
    return true;
  };

  // Discounts
  const fetchDiscounts = async () => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { data } = await client.from('discounts').select('*');
        if (data) setDiscounts(data);
      }
    }
  };

  const addDiscount = async (discount: Omit<Discount, 'id'>): Promise<boolean> => {
    const newRecord: Discount = {
      ...discount,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString()
    };

    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('discounts').insert([newRecord]);
        if (error) return false;
        await fetchDiscounts();
        return true;
      }
    }

    setDiscounts(prev => [...prev, newRecord]);
    return true;
  };

  const updateDiscount = async (id: string, updates: Partial<Discount>): Promise<boolean> => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('discounts').update(updates).eq('id', id);
        if (error) return false;
        await fetchDiscounts();
        return true;
      }
    }

    setDiscounts(prev => prev.map(d => d.id === id ? { ...d, ...updates } : d));
    return true;
  };

  const deleteDiscount = async (id: string): Promise<boolean> => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('discounts').delete().eq('id', id);
        if (error) return false;
        await fetchDiscounts();
        return true;
      }
    }

    setDiscounts(prev => prev.filter(d => d.id !== id));
    return true;
  };

  // Payment Methods
  const fetchPaymentMethods = async () => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { data } = await client.from('payment_methods').select('*');
        if (data) setPaymentMethods(data);
      }
    }
  };

  const addPaymentMethod = async (method: Omit<PaymentMethod, 'id'>): Promise<boolean> => {
    const newRecord: PaymentMethod = {
      ...method,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString()
    };

    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('payment_methods').insert([newRecord]);
        if (error) return false;
        await fetchPaymentMethods();
        return true;
      }
    }

    setPaymentMethods(prev => [...prev, newRecord]);
    return true;
  };

  const updatePaymentMethod = async (id: string, updates: Partial<PaymentMethod>): Promise<boolean> => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('payment_methods').update(updates).eq('id', id);
        if (error) return false;
        await fetchPaymentMethods();
        return true;
      }
    }

    setPaymentMethods(prev => prev.map(pm => pm.id === id ? { ...pm, ...updates } : pm));
    return true;
  };

  const deletePaymentMethod = async (id: string): Promise<boolean> => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('payment_methods').delete().eq('id', id);
        if (error) return false;
        await fetchPaymentMethods();
        return true;
      }
    }

    setPaymentMethods(prev => prev.filter(pm => pm.id !== id));
    return true;
  };

  // Settings
  const fetchSettings = async () => {
    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { data } = await client.from('settings').select('*');
        if (data && data.length > 0) setSettings(data[0]);
      }
    }
  };

  const updateSettings = async (updates: Partial<POSSettings>): Promise<boolean> => {
    const updated = { ...settings, ...updates };

    if (isConnected) {
      const client = getSupabase();
      if (client) {
        const { error } = await client.from('settings').update(updates).eq('id', settings.id);
        if (error) return false;
        await fetchSettings();
        return true;
      }
    }

    setSettings(updated);
    return true;
  };

  return (
    <POSContext.Provider
      value={{
        dbConfig,
        isConnected,
        isSupabaseLoading,
        setDBConfig,
        disconnectDB,
        currentUser,
        setCurrentUser,
        login,
        signup,
        logout,
        profiles,
        categories,
        suppliers,
        customers,
        warehouses,
        products,
        sales,
        saleItems,
        purchases,
        purchaseItems,
        returns,
        taxes,
        discounts,
        paymentMethods,
        settings,
        fetchProfiles,
        addProfile,
        updateProfile,
        fetchCategories,
        addCategory,
        updateCategory,
        deleteCategory,
        fetchSuppliers,
        addSupplier,
        updateSupplier,
        deleteSupplier,
        fetchCustomers,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        fetchWarehouses,
        addWarehouse,
        updateWarehouse,
        deleteWarehouse,
        fetchProducts,
        addProduct,
        updateProduct,
        deleteProduct,
        fetchSales,
        addSale,
        fetchPurchases,
        addPurchase,
        updatePurchaseStatus,
        fetchReturns,
        addReturn,
        fetchTaxes,
        addTax,
        updateTax,
        deleteTax,
        fetchDiscounts,
        addDiscount,
        updateDiscount,
        deleteDiscount,
        fetchPaymentMethods,
        addPaymentMethod,
        updatePaymentMethod,
        deletePaymentMethod,
        fetchSettings,
        updateSettings
      }}
    >
      {children}
    </POSContext.Provider>
  );
};

export const usePOS = () => {
  const context = useContext(POSContext);
  if (context === undefined) {
    throw new Error('usePOS must be used within a POSProvider');
  }
  return context;
};
