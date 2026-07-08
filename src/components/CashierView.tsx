import React, { useState, useEffect, useRef } from 'react';
import { usePOS } from '../context/POSContext';
import { Product, Customer, SaleItem, Sale } from '../types';
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  Percent,
  Check,
  UserPlus,
  Coins,
  Receipt,
  FileSpreadsheet,
  FileText,
  Printer,
  ChevronRight,
  Info,
  X,
  CreditCard
} from 'lucide-react';

export const CashierView: React.FC = () => {
  const {
    products,
    categories,
    customers,
    addCustomer,
    addSale,
    settings,
    currentUser,
    paymentMethods,
    taxes,
    discounts
  } = usePOS();

  // Cart state
  const [cartItems, setCartItems] = useState<{ product: Product; quantity: number }[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Checkout & Customer state
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustEmail, setNewCustEmail] = useState('');

  // Discount & Tax level states
  const [orderDiscount, setOrderDiscount] = useState<number>(0); // fixed or percentage rate
  const [orderDiscountType, setOrderDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [orderTaxRate, setOrderTaxRate] = useState<number>(15); // default VAT % in Saudi Arabia is 15%

  // Checkout payment modal
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('نقدي');
  const [cashReceived, setCashReceived] = useState<string>('');
  const [completedSale, setCompletedSale] = useState<{ sale: Sale; items: any[] } | null>(null);

  // Focus search input on mount
  const searchInputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, []);

  // Barcode quick scan auto-add
  useEffect(() => {
    if (searchQuery.trim()) {
      const barcodeProduct = products.find(
        p => p.status === 'نشط' && p.barcode && p.barcode.trim() === searchQuery.trim()
      );
      if (barcodeProduct) {
        addToCart(barcodeProduct);
        setSearchQuery(''); // clear barcode input for next scan
      }
    }
  }, [searchQuery, products]);

  // Cart operations
  const addToCart = (product: Product) => {
    if (product.stock_quantity <= 0) {
      alert(`عذراً، المنتج ${product.name} غير متوفر بالمخزن حالياً.`);
      return;
    }

    setCartItems(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock_quantity) {
          alert(`لا يمكنك إضافة المزيد من المنتج ${product.name}. تم الوصول للحد الأقصى للمخزون المتوفر (${product.stock_quantity}).`);
          return prev;
        }
        return prev.map(item =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCartItems(prev => {
      return prev.map(item => {
        if (item.product.id === productId) {
          const newQty = item.quantity + delta;
          if (newQty <= 0) return null;
          if (newQty > item.product.stock_quantity) {
            alert(`الكمية المطلوبة تتجاوز المخزون المتوفر (${item.product.stock_quantity})`);
            return item;
          }
          return { ...item, quantity: newQty };
        }
        return item;
      }).filter(Boolean) as { product: Product; quantity: number }[];
    });
  };

  const removeFromCart = (productId: string) => {
    setCartItems(prev => prev.filter(item => item.product.id !== productId));
  };

  const clearCart = () => {
    setCartItems([]);
    setSelectedCustomer(null);
    setOrderDiscount(0);
  };

  // Calculations
  const getSubtotal = () => {
    return cartItems.reduce((acc, item) => {
      const price = item.product.selling_price;
      // Subtract individual product discount if set
      const discountAmount = price * (item.product.discount_rate / 100);
      return acc + (price - discountAmount) * item.quantity;
    }, 0);
  };

  const getDiscountAmount = (subtotal: number) => {
    if (orderDiscountType === 'percentage') {
      return subtotal * (orderDiscount / 100);
    }
    return Math.min(orderDiscount, subtotal);
  };

  const getTaxAmount = (taxableAmount: number) => {
    return taxableAmount * (orderTaxRate / 100);
  };

  const calculateTotals = () => {
    const subtotal = getSubtotal();
    const discountAmount = getDiscountAmount(subtotal);
    const taxableAmount = Math.max(0, subtotal - discountAmount);
    const taxAmount = getTaxAmount(taxableAmount);
    const total = taxableAmount + taxAmount;

    return {
      subtotal,
      discountAmount,
      taxAmount,
      total
    };
  };

  const { subtotal, discountAmount, taxAmount, total } = calculateTotals();

  // Create new customer quick action
  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName) return;

    const newCust: Omit<Customer, 'id'> = {
      name: newCustName,
      phone: newCustPhone,
      email: newCustEmail,
      loyalty_points: 0
    };

    const success = await addCustomer(newCust);
    if (success) {
      // Find the created customer by phone or name
      const freshCustomer = customers.find(c => c.name === newCustName || (newCustPhone && c.phone === newCustPhone));
      if (freshCustomer) {
        setSelectedCustomer(freshCustomer);
      } else if (customers.length > 0) {
        // Fallback to last added customer
        setSelectedCustomer(customers[customers.length - 1]);
      }
      setShowCustomerModal(false);
      setNewCustName('');
      setNewCustPhone('');
      setNewCustEmail('');
    }
  };

  // Complete checkout sale
  const handleCheckout = async () => {
    if (cartItems.length === 0) return;
    
    // Set cash received helper defaults
    setCashReceived(Math.ceil(total).toString());
    setSelectedPaymentMethod('نقدي');
    setShowPaymentModal(true);
  };

  const handleFinalizePayment = async () => {
    if (cartItems.length === 0) return;

    const cash = parseFloat(cashReceived) || total;
    const change = Math.max(0, cash - total);

    const saleRecord: Omit<Sale, 'id' | 'created_at'> = {
      cashier_id: currentUser?.id || 'admin-uuid',
      cashier_name: currentUser?.name || 'المدير العام',
      customer_id: selectedCustomer?.id,
      customer_name: selectedCustomer?.name,
      subtotal,
      tax_amount: taxAmount,
      discount_amount: discountAmount,
      total_amount: total,
      payment_method: selectedPaymentMethod,
      received_amount: cash,
      change_amount: change
    };

    const itemsRecord: Omit<SaleItem, 'id' | 'sale_id'>[] = cartItems.map(item => {
      const price = item.product.selling_price;
      const productDiscount = price * (item.product.discount_rate / 100);
      const totalItemPrice = (price - productDiscount) * item.quantity;
      
      return {
        product_id: item.product.id,
        product_name: item.product.name,
        quantity: item.quantity,
        unit_price: price,
        tax_rate: item.product.tax_rate || 0,
        discount_rate: item.product.discount_rate || 0,
        total_price: totalItemPrice
      };
    });

    const success = await addSale(saleRecord, itemsRecord);
    if (success) {
      // Keep a local copy to display receipt
      setCompletedSale({
        sale: {
          id: crypto.randomUUID().split('-')[0].toUpperCase(),
          ...saleRecord,
          created_at: new Date().toISOString()
        } as Sale,
        items: cartItems
      });
      // Clear cart
      setCartItems([]);
      setSelectedCustomer(null);
      setOrderDiscount(0);
    } else {
      alert('حدث خطأ أثناء حفظ الفاتورة، يرجى المحاولة لاحقاً.');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Filter products by category & search query
  const filteredProducts = products.filter(p => {
    const matchesCategory = selectedCategory === 'all' || p.category_id === selectedCategory;
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.barcode && p.barcode.includes(searchQuery));
    const isActive = p.status === 'نشط';
    return matchesCategory && matchesSearch && isActive;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-80px)] overflow-hidden font-sans selection:bg-indigo-500 selection:text-white" dir="rtl">
      
      {/* Products Display Grid Area (9 Cols) */}
      <div className="lg:col-span-8 flex flex-col h-full overflow-hidden">
        
        {/* Categories Bar & Search Input */}
        <div className="bg-white border border-slate-200 p-4 rounded-2xl mb-4 space-y-3.5 shadow-sm">
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Search */}
            <div className="relative flex-1">
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث باسم المنتج، كود الصنف، أو امسح الباركود..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2.5 pr-10 pl-4 text-slate-800 text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all"
              />
              <Search className="absolute right-3.5 top-3.5 w-4 h-4 text-slate-400" />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute left-3 top-3.5 text-xs text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Loyalty & Customer Quick Trigger */}
            <div className="flex items-center gap-2">
              <select
                value={selectedCustomer?.id || ''}
                onChange={(e) => {
                  const cust = customers.find(c => c.id === e.target.value);
                  setSelectedCustomer(cust || null);
                }}
                className="bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-xl py-2.5 px-3 focus:outline-none focus:border-indigo-500 transition-colors"
              >
                <option value="">-- اختر عميل (اختياري) --</option>
                {customers.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.phone || 'بدون رقم'})
                  </option>
                ))}
              </select>
              <button
                onClick={() => setShowCustomerModal(true)}
                className="bg-slate-100 hover:bg-slate-200 border border-slate-200 p-2.5 text-indigo-600 rounded-xl transition-all"
                title="إضافة عميل سريع"
              >
                <UserPlus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Categories Selector */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`py-1.5 px-4 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategory === 'all'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              الكل
            </button>
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`py-1.5 px-4 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedCategory === cat.id
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Products Grid list */}
        <div className="flex-1 overflow-y-auto pr-1">
          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center h-full flex flex-col items-center justify-center shadow-sm">
              <ShoppingCart className="w-12 h-12 text-slate-300 mb-3" />
              <p className="text-slate-600 text-sm font-bold">
                لا توجد أصناف تطابق البحث أو التصنيف المحدد.
              </p>
              <p className="text-xs text-slate-400 mt-1">
                تأكد من إضافة الأصناف وتفعيل حالتها كـ "نشط" من لوحة التحكم.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredProducts.map(prod => {
                const discountVal = prod.selling_price * (prod.discount_rate / 100);
                const finalPrice = prod.selling_price - discountVal;

                return (
                  <button
                    key={prod.id}
                    onClick={() => addToCart(prod)}
                    className="bg-white hover:bg-slate-50 border border-slate-200 hover:border-indigo-300 p-4 rounded-2xl transition-all duration-200 text-right flex flex-col justify-between group relative overflow-hidden h-44 shadow-sm"
                  >
                    {prod.discount_rate > 0 && (
                      <span className="absolute top-2.5 left-2.5 bg-rose-500 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-md">
                        خصم {prod.discount_rate}%
                      </span>
                    )}

                    {/* Stock indicator badge */}
                    <span className={`absolute top-2.5 right-2.5 text-[9px] font-mono px-1.5 py-0.5 rounded-md ${
                      prod.stock_quantity <= prod.min_stock
                        ? 'bg-rose-500/10 text-rose-600 border border-rose-500/20'
                        : 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                    }`}>
                      المخزون: {prod.stock_quantity}
                    </span>

                    {/* Stylized Visual Placeholder or URL */}
                    <div className="w-full h-16 rounded-xl overflow-hidden mb-3 bg-slate-50 border border-slate-100 flex items-center justify-center">
                      {prod.image_url ? (
                        <img
                          src={prod.image_url}
                          alt={prod.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span className="text-xl font-bold text-slate-300 font-mono">
                          {prod.name.substring(0, 2)}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-xs font-bold text-slate-800 truncate w-full" title={prod.name}>
                        {prod.name}
                      </h3>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono font-bold text-indigo-600">
                          {finalPrice.toFixed(2)} {settings.currency}
                        </span>
                        {prod.discount_rate > 0 && (
                          <span className="text-[10px] font-mono text-slate-400 line-through">
                            {prod.selling_price.toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Cart Panel Sidebar (4 Cols) */}
      <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl flex flex-col h-full overflow-hidden shadow-sm">
        
        {/* Cart Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-800">سلة المبيعات النشطة</h2>
            <span className="bg-slate-200 text-slate-600 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full">
              {cartItems.reduce((acc, curr) => acc + curr.quantity, 0)} عناصر
            </span>
          </div>
          {cartItems.length > 0 && (
            <button
              onClick={clearCart}
              className="text-xs text-rose-600 hover:text-rose-500 transition-colors flex items-center gap-1 font-bold"
            >
              <Trash2 className="w-3.5 h-3.5" />
              تفريغ
            </button>
          )}
        </div>

        {/* Selected Customer Loyalty Indicator */}
        {selectedCustomer && (
          <div className="bg-indigo-50/50 border-b border-slate-100 p-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Coins className="w-4 h-4 text-indigo-600" />
              <div>
                <p className="text-xs font-bold text-slate-800">{selectedCustomer.name}</p>
                <p className="text-[10px] text-slate-500">رصيد نقاط الولاء: {selectedCustomer.loyalty_points || 0}</p>
              </div>
            </div>
            <button
              onClick={() => setSelectedCustomer(null)}
              className="text-[10px] text-rose-600 hover:text-rose-500 font-bold"
            >
              إلغاء التعيين
            </button>
          </div>
        )}

        {/* Cart Items List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cartItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-slate-400">
              <ShoppingCart className="w-8 h-8 text-slate-300 mb-2" />
              <p className="text-xs font-bold text-slate-600">السلة فارغة حالياً.</p>
              <p className="text-[10px] text-slate-400 mt-1">امسح الباركود أو انقر على المنتجات باليسار للإضافة.</p>
            </div>
          ) : (
            cartItems.map(item => {
              const basePrice = item.product.selling_price;
              const productDiscount = basePrice * (item.product.discount_rate / 100);
              const singlePrice = basePrice - productDiscount;
              const rowTotal = singlePrice * item.quantity;

              return (
                <div key={item.product.id} className="flex items-center justify-between gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-bold text-slate-800 truncate" title={item.product.name}>
                      {item.product.name}
                    </h4>
                    <span className="text-[10px] font-mono text-slate-500">
                      {singlePrice.toFixed(2)} x {item.quantity} {settings.currency}
                    </span>
                  </div>

                  {/* Quantity Actions */}
                  <div className="flex items-center gap-1.5 bg-white rounded-lg p-1 border border-slate-200">
                    <button
                      onClick={() => updateQuantity(item.product.id, -1)}
                      className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-800"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-mono font-bold px-2 text-slate-700">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.product.id, 1)}
                      className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-800"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Total price & delete */}
                  <div className="text-left min-w-[70px] flex flex-col items-end">
                    <span className="text-xs font-bold font-mono text-slate-800">
                      {rowTotal.toFixed(2)}
                    </span>
                    <button
                      onClick={() => removeFromCart(item.product.id)}
                      className="text-slate-400 hover:text-rose-600 p-0.5 mt-0.5 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Discount, Tax Adjusters & Totals */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-3.5">
          {/* Quick Adjusters */}
          <div className="grid grid-cols-2 gap-3 pb-3 border-b border-slate-200">
            <div>
              <label className="block text-[10px] text-slate-500 mb-1 font-bold">الخصم الإجمالي</label>
              <div className="flex rounded-lg bg-white p-1 border border-slate-200">
                <input
                  type="number"
                  min="0"
                  value={orderDiscount}
                  onChange={(e) => setOrderDiscount(Math.max(0, parseFloat(e.target.value) || 0))}
                  className="w-full bg-transparent border-none text-xs text-slate-800 focus:outline-none px-2 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setOrderDiscountType(prev => prev === 'percentage' ? 'fixed' : 'percentage')}
                  className="bg-slate-100 text-indigo-600 hover:bg-slate-200 px-1.5 py-0.5 rounded text-[10px] font-bold"
                >
                  {orderDiscountType === 'percentage' ? '%' : 'ثابت'}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[10px] text-slate-500 mb-1 font-bold">معدل الضريبة VAT</label>
              <select
                value={orderTaxRate}
                onChange={(e) => setOrderTaxRate(parseFloat(e.target.value) || 0)}
                className="w-full bg-white border border-slate-200 text-slate-700 text-xs rounded-lg py-1.5 px-2 focus:outline-none focus:border-indigo-500"
              >
                <option value="0">معفى 0%</option>
                <option value="5">مخفض 5%</option>
                <option value="15">الضريبة العامة 15%</option>
              </select>
            </div>
          </div>

          {/* Pricing Summary */}
          <div className="space-y-1.5 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>المجموع الفرعي:</span>
              <span className="font-mono font-bold text-slate-700">{subtotal.toFixed(2)} {settings.currency}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-rose-600 font-bold">
                <span>خصم الفاتورة:</span>
                <span className="font-mono">-{discountAmount.toFixed(2)} {settings.currency}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>الضريبة المضافة ({orderTaxRate}%):</span>
              <span className="font-mono font-bold text-slate-700">{taxAmount.toFixed(2)} {settings.currency}</span>
            </div>
            <div className="flex justify-between text-lg font-bold text-indigo-600 pt-2 border-t border-dashed border-slate-200">
              <span>الإجمالي النهائي:</span>
              <span className="font-mono text-xl">{total.toFixed(2)} {settings.currency}</span>
            </div>
          </div>

          {/* Checkout Button */}
          <button
            onClick={handleCheckout}
            disabled={cartItems.length === 0}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white disabled:text-slate-400 font-bold py-3 rounded-xl transition-all shadow-md text-sm flex items-center justify-center gap-2 mt-2 cursor-pointer disabled:cursor-not-allowed"
          >
            <Receipt className="w-4 h-4" />
            تأكيد الطلب والدفع (F10)
          </button>
        </div>
      </div>

      {/* QUICK CUSTOMER MODAL */}
      {showCustomerModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 relative shadow-xl">
            <button
              onClick={() => setShowCustomerModal(false)}
              className="absolute top-4 left-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-base font-bold text-slate-800 mb-4 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-indigo-600" />
              إضافة عميل سريع بالنظام
            </h3>
            <form onSubmit={handleCreateCustomer} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-500 mb-1.5 font-bold">اسم العميل بالكامل *</label>
                <input
                  type="text"
                  required
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="أدخل الاسم الثنائي أو الثلاثي"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1.5 font-bold">رقم الجوال</label>
                <input
                  type="tel"
                  value={newCustPhone}
                  onChange={(e) => setNewCustPhone(e.target.value)}
                  placeholder="05xxxxxxxx"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1.5 font-bold">البريد الإلكتروني</label>
                <input
                  type="email"
                  value={newCustEmail}
                  onChange={(e) => setNewCustEmail(e.target.value)}
                  placeholder="customer@email.com"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-sm focus:outline-none text-left focus:border-indigo-500"
                  dir="ltr"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-indigo-600 text-white font-bold py-2.5 rounded-xl text-xs hover:bg-indigo-700 transition-all cursor-pointer"
              >
                حفظ وتعيين العميل
              </button>
            </form>
          </div>
        </div>
      )}

      {/* PAYMENT PROCESS MODAL */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-xl p-6 relative flex flex-col max-h-[90vh] shadow-xl text-slate-800">
            <button
              onClick={() => setShowPaymentModal(false)}
              className="absolute top-4 left-4 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            {!completedSale ? (
              <>
                <h3 className="text-base font-bold text-slate-800 mb-6 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-indigo-600" />
                  إكمال عملية التحصيل والدفع
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 overflow-y-auto mb-6">
                  {/* Left block: details */}
                  <div className="space-y-4">
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                      <span className="text-xs text-slate-500 block mb-1 font-bold">المبلغ المطلوب سداده</span>
                      <span className="text-2xl font-mono font-bold text-indigo-600">
                        {total.toFixed(2)} {settings.currency}
                      </span>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-500 mb-2 font-bold">طريقة الدفع الفعالة</label>
                      <div className="grid grid-cols-3 gap-2">
                        {['نقدي', 'بطاقة شبكة', 'آجل'].map(method => (
                          <button
                            key={method}
                            type="button"
                            onClick={() => setSelectedPaymentMethod(method)}
                            className={`py-3 px-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                              selectedPaymentMethod === method
                                ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                                : 'border-slate-200 bg-slate-50 text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                            }`}
                          >
                            {method}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right block: Cash back calculator */}
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs text-slate-500 mb-2 font-bold">المبلغ المستلم من العميل</label>
                      <input
                        type="number"
                        step="0.01"
                        value={cashReceived}
                        onChange={(e) => setCashReceived(e.target.value)}
                        placeholder="0.00"
                        className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl py-3 px-4 text-slate-800 text-xl font-mono font-bold text-center focus:outline-none focus:border-indigo-500"
                      />
                    </div>

                    {/* Quick helper buttons for currency receipt */}
                    <div className="grid grid-cols-4 gap-1.5">
                      {[10, 20, 50, 100, 200, 500].map(val => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setCashReceived(val.toString())}
                          className="bg-slate-100 hover:bg-slate-200 border border-slate-200 text-[10px] font-mono font-bold py-1 rounded-md text-slate-600 cursor-pointer"
                        >
                          +{val}
                        </button>
                      ))}
                    </div>

                    {/* Return calculations */}
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
                      <span className="text-xs text-slate-500 font-bold">المبلغ المتبقي للعميل (الباقي):</span>
                      <span className="text-lg font-mono font-bold text-amber-600">
                        {Math.max(0, (parseFloat(cashReceived) || 0) - total).toFixed(2)} {settings.currency}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleFinalizePayment}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold py-3.5 rounded-xl text-sm transition-all cursor-pointer"
                >
                  حفظ الفاتورة وترحيل المعاملة لـ Supabase
                </button>
              </>
            ) : (
              /* Receipt Invoice Preview */
              <div className="flex flex-col flex-1 min-h-0">
                <div className="flex-1 overflow-y-auto pr-2 mb-4 space-y-4">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-center">
                    <h4 className="text-sm font-bold text-emerald-800 mb-1">🎉 تم تسجيل وحفظ الفاتورة بنجاح!</h4>
                    <p className="text-xs text-slate-500">تم تسجيل نقاط الولاء وتعديل كميات المخزون في Supabase تلقائياً.</p>
                  </div>

                  {/* HTML Thermal Receipt Layout */}
                  <div id="pos-receipt-print" className="bg-white text-slate-900 p-6 rounded-2xl max-w-sm mx-auto shadow-md font-sans text-xs space-y-4 border border-slate-100">
                    <div className="text-center space-y-1">
                      <h2 className="text-base font-black tracking-wide">{settings.store_name}</h2>
                      {settings.store_address && <p className="text-[10px] text-slate-600">{settings.store_address}</p>}
                      {settings.store_phone && <p className="text-[10px] text-slate-600">هاتف: {settings.store_phone}</p>}
                      {settings.tax_number && <p className="text-[10px] font-mono">الرقم الضريبي: {settings.tax_number}</p>}
                      <div className="border-b border-dashed border-slate-300 my-2" />
                      <p className="font-bold text-slate-800">فاتورة تبسيطية ضريبية</p>
                    </div>

                    <div className="space-y-0.5 text-[10px] text-slate-700">
                      <div className="flex justify-between">
                        <span>رقم الفاتورة:</span>
                        <span className="font-mono font-bold">#{completedSale.sale.id}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>التاريخ والوقت:</span>
                        <span className="font-mono">{new Date(completedSale.sale.created_at).toLocaleString('ar-SA')}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>الكاشير:</span>
                        <span>{completedSale.sale.cashier_name}</span>
                      </div>
                      {selectedCustomer && (
                        <div className="flex justify-between">
                          <span>العميل:</span>
                          <span>{selectedCustomer.name}</span>
                        </div>
                      )}
                    </div>

                    <div className="border-b border-dashed border-slate-300 my-2" />

                    {/* Table items */}
                    <table className="w-full text-[10px]">
                      <thead>
                        <tr className="border-b border-slate-200 text-right">
                          <th className="pb-1 text-right">الصنف</th>
                          <th className="pb-1 text-center">الكمية</th>
                          <th className="pb-1 text-left">الإجمالي</th>
                        </tr>
                      </thead>
                      <tbody>
                        {completedSale.items.map((item, index) => {
                          const base = item.product.selling_price;
                          const discountAmt = base * (item.product.discount_rate / 100);
                          const single = base - discountAmt;
                          return (
                            <tr key={index} className="border-b border-slate-100">
                              <td className="py-1">{item.product.name}</td>
                              <td className="py-1 text-center">{item.quantity}</td>
                              <td className="py-1 text-left font-mono">{(single * item.quantity).toFixed(2)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>

                    {/* Totals print */}
                    <div className="space-y-1 text-[11px] font-medium pt-2">
                      <div className="flex justify-between">
                        <span>المجموع الخاضع للضريبة:</span>
                        <span className="font-mono">{(completedSale.sale.subtotal - completedSale.sale.discount_amount).toFixed(2)} {settings.currency}</span>
                      </div>
                      {completedSale.sale.discount_amount > 0 && (
                        <div className="flex justify-between text-rose-600">
                          <span>الخصم الكلي:</span>
                          <span className="font-mono">-{completedSale.sale.discount_amount.toFixed(2)} {settings.currency}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>ضريبة القيمة المضافة ({orderTaxRate}%):</span>
                        <span className="font-mono">{completedSale.sale.tax_amount.toFixed(2)} {settings.currency}</span>
                      </div>
                      <div className="flex justify-between font-bold text-slate-900 border-t border-dashed border-slate-300 pt-2 text-xs">
                        <span>الإجمالي شامل الضريبة:</span>
                        <span className="font-mono">{completedSale.sale.total_amount.toFixed(2)} {settings.currency}</span>
                      </div>
                    </div>

                    <div className="border-b border-dashed border-slate-300 my-2" />

                    <div className="space-y-0.5 text-[10px] text-slate-700 font-mono">
                      <div className="flex justify-between">
                        <span>طريقة الدفع:</span>
                        <span>{completedSale.sale.payment_method}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>المبلغ المستلم:</span>
                        <span>{completedSale.sale.received_amount.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>الباقي المرتجع:</span>
                        <span>{completedSale.sale.change_amount.toFixed(2)}</span>
                      </div>
                    </div>

                    <div className="text-center pt-4 text-[10px] font-bold text-slate-600">
                      {settings.receipt_footer || 'شكراً لزيارتكم!'}
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setShowPaymentModal(false);
                      setCompletedSale(null);
                    }}
                    className="flex-1 border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs py-3 rounded-xl transition-all font-bold cursor-pointer"
                  >
                    متابعة مبيعات جديدة
                  </button>
                  <button
                    onClick={handlePrint}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition-all text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    طباعة الفاتورة الفورية (Ctrl+P)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
