import React, { useState } from 'react';
import { usePOS } from '../context/POSContext';
import { Category, Supplier, Customer, Warehouse } from '../types';
import {
  TrendingUp,
  DollarSign,
  Package,
  AlertCircle,
  FileText,
  FileSpreadsheet,
  Download,
  Plus,
  Trash2,
  Users,
  Building,
  Briefcase,
  Layers,
  ChevronLeft,
  ChevronRight,
  Info
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const {
    sales,
    saleItems,
    products,
    categories,
    suppliers,
    customers,
    warehouses,
    addCategory,
    deleteCategory,
    addSupplier,
    deleteSupplier,
    addCustomer,
    deleteCustomer,
    addWarehouse,
    deleteWarehouse,
    settings
  } = usePOS();

  // Active sub-tab inside admin workspace
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'categories' | 'suppliers' | 'customers' | 'warehouses' | 'sales'>('overview');

  // Input forms local state
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  const [supName, setSupName] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supEmail, setSupEmail] = useState('');
  const [supAddr, setSupAddr] = useState('');

  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custAddr, setCustAddr] = useState('');

  const [whName, setWhName] = useState('');
  const [whLoc, setWhLoc] = useState('');
  const [whManager, setWhManager] = useState('');

  // Calculations for executive dashboard
  const getDashboardStats = () => {
    const totalSalesSum = sales.reduce((acc, curr) => acc + curr.total_amount, 0);
    
    // Profit Calculation (Sale Price - Cost Price) per item sold
    let totalProfit = 0;
    sales.forEach(sale => {
      const items = saleItems.filter(si => si.sale_id === sale.id);
      items.forEach(item => {
        const prod = products.find(p => p.id === item.product_id);
        if (prod) {
          const cost = prod.purchase_price;
          const revenue = item.unit_price * (1 - item.discount_rate / 100);
          totalProfit += (revenue - cost) * item.quantity;
        } else {
          // fallback if product deleted
          totalProfit += (item.unit_price * 0.25) * item.quantity; // 25% profit margin fallback
        }
      });
    });

    const totalItemsCount = saleItems.reduce((acc, curr) => acc + curr.quantity, 0);
    const lowStockCount = products.filter(p => p.stock_quantity <= p.min_stock).length;

    return {
      totalSalesSum,
      totalProfit,
      totalItemsCount,
      lowStockCount
    };
  };

  const { totalSalesSum, totalProfit, totalItemsCount, lowStockCount } = getDashboardStats();

  // Export helper functions
  const handleExportCSV = () => {
    if (sales.length === 0) {
      alert('لا توجد بيانات مبيعات لتصديرها حالياً.');
      return;
    }

    // Build standard CSV
    let csvContent = '\uFEFF'; // UTF-8 BOM for Excel Arabic support
    csvContent += 'رقم الفاتورة,التاريخ والوقت,الكاشير,العميل,المجموع الفرعي,الخصم,الضريبة,الإجمالي النهائي,طريقة الدفع\n';

    sales.forEach(sale => {
      const row = [
        `#${sale.id.substring(0, 8)}`,
        new Date(sale.created_at).toLocaleString('ar-SA'),
        sale.cashier_name || 'المدير العام',
        sale.customer_name || 'عميل نقدي',
        sale.subtotal.toFixed(2),
        sale.discount_amount.toFixed(2),
        sale.tax_amount.toFixed(2),
        sale.total_amount.toFixed(2),
        sale.payment_method
      ].join(',');
      csvContent += row + '\n';
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `PrimePOS_Sales_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintReport = () => {
    window.print();
  };

  // CRUD Forms handlers
  const handleAddCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName) return;
    const success = await addCategory({ name: catName, description: catDesc });
    if (success) {
      setCatName('');
      setCatDesc('');
    }
  };

  const handleAddSupplierSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supName) return;
    const success = await addSupplier({ name: supName, phone: supPhone, email: supEmail, address: supAddr });
    if (success) {
      setSupName('');
      setSupPhone('');
      setSupEmail('');
      setSupAddr('');
    }
  };

  const handleAddCustomerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!custName) return;
    const success = await addCustomer({ name: custName, phone: custPhone, email: custEmail, address: custAddr, loyalty_points: 0 });
    if (success) {
      setCustName('');
      setCustPhone('');
      setCustEmail('');
      setCustAddr('');
    }
  };

  const handleAddWarehouseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!whName) return;
    const success = await addWarehouse({ name: whName, location: whLoc, manager: whManager });
    if (success) {
      setWhName('');
      setWhLoc('');
      setWhManager('');
    }
  };

  return (
    <div className="space-y-6 font-sans selection:bg-indigo-500 selection:text-white" dir="rtl">
      
      {/* Visual Executive Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Sales */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-500 block">إجمالي المبيعات</span>
            <span className="text-xl font-mono font-black text-slate-800">
              {totalSalesSum.toFixed(2)} {settings.currency}
            </span>
          </div>
          <div className="w-10 h-10 bg-indigo-50 border border-indigo-100 rounded-xl flex items-center justify-center text-indigo-600">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {/* Profits */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-500 block">صافي الأرباح المقدرة</span>
            <span className="text-xl font-mono font-black text-emerald-600">
              {totalProfit.toFixed(2)} {settings.currency}
            </span>
          </div>
          <div className="w-10 h-10 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        {/* Items Sold */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-500 block">قطع تم بيعها</span>
            <span className="text-xl font-mono font-black text-slate-800">
              {totalItemsCount} قطعة
            </span>
          </div>
          <div className="w-10 h-10 bg-slate-50 border border-slate-150 rounded-xl flex items-center justify-center text-slate-600">
            <Package className="w-5 h-5" />
          </div>
        </div>

        {/* Low Stock count */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-500 block">أصناف تحت حد المخزون</span>
            <span className={`text-xl font-mono font-black ${lowStockCount > 0 ? 'text-rose-600' : 'text-slate-400'}`}>
              {lowStockCount} أصناف
            </span>
          </div>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
            lowStockCount > 0
              ? 'bg-rose-50 text-rose-600 border-rose-200 animate-pulse'
              : 'bg-slate-50 text-slate-400 border-transparent'
          }`}>
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

      </div>

      {/* Internal Navigation Sub-tabs */}
      <div className="flex border-b border-slate-200 gap-2 overflow-x-auto pb-1">
        {[
          { id: 'overview', title: 'مبيعات وتقارير', icon: TrendingUp },
          { id: 'categories', title: 'إدارة التصنيفات', icon: Layers },
          { id: 'suppliers', title: 'إدارة الموردين', icon: Briefcase },
          { id: 'customers', title: 'إدارة العملاء', icon: Users },
          { id: 'warehouses', title: 'إدارة المخازن', icon: Building }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveSubTab(tab.id as any)}
            className={`flex items-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeSubTab === tab.id
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-850 hover:bg-slate-50'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.title}
          </button>
        ))}
      </div>

      {/* SUB-TABS CONTENT AREA */}

      {/* 1. OVERVIEW & EXPORTS */}
      {activeSubTab === 'overview' && (
        <div className="space-y-6">
          {/* Export & Action Panel */}
          <div className="flex flex-wrap justify-between items-center gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-xs font-bold text-slate-700">التقارير وسجلات حركة المبيعات</span>
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrintReport}
                className="bg-slate-50 hover:bg-slate-100 text-slate-600 font-bold py-2 px-3 rounded-lg text-xs flex items-center gap-1.5 transition-all border border-slate-200 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                تصدير PDF / طباعة
              </button>
              <button
                onClick={handleExportCSV}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-3 rounded-lg text-xs flex items-center gap-1.5 transition-all shadow-md shadow-indigo-100 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                تصدير ملف Excel
              </button>
            </div>
          </div>

          {/* Sales History Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
              <h3 className="text-xs font-bold text-slate-800">سجل الفواتير المؤرشفة بالنظام</h3>
              <span className="text-[10px] text-slate-400 font-bold">حفظ فوري وسحابي</span>
            </div>

            {sales.length === 0 ? (
              <div className="p-12 text-center text-slate-400 flex flex-col items-center justify-center">
                <FileText className="w-10 h-10 text-slate-300 mb-2 animate-pulse" />
                <p className="text-xs font-bold text-slate-600">لا توجد عمليات مبيعات مؤرشفة بعد.</p>
                <p className="text-[10px] text-slate-400 mt-1">قم بإجراء عمليات بيع من شاشة الكاشير لتظهر هنا تلقائياً.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <th className="p-4 font-bold">رقم الفاتورة</th>
                      <th className="p-4 font-bold">تاريخ المعاملة</th>
                      <th className="p-4 font-bold">الكاشير المسؤول</th>
                      <th className="p-4 font-bold">العميل</th>
                      <th className="p-4 font-bold text-center">طريقة الدفع</th>
                      <th className="p-4 font-bold text-left">مجموع فرعي</th>
                      <th className="p-4 font-bold text-left">الخصومات</th>
                      <th className="p-4 font-bold text-left">الضريبة المضافة</th>
                      <th className="p-4 font-bold text-left">الإجمالي</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sales.map(sale => (
                      <tr key={sale.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors text-slate-600">
                        <td className="p-4 font-mono font-bold text-indigo-600">#{sale.id.substring(0, 8)}</td>
                        <td className="p-4 text-slate-600">{new Date(sale.created_at).toLocaleString('ar-SA')}</td>
                        <td className="p-4 text-slate-700 font-bold">{sale.cashier_name || 'المدير العام'}</td>
                        <td className="p-4 text-slate-700">{sale.customer_name || 'عميل نقدي'}</td>
                        <td className="p-4 text-center">
                          <span className="bg-slate-100 border border-slate-200 text-slate-600 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                            {sale.payment_method}
                          </span>
                        </td>
                        <td className="p-4 text-left font-mono">{sale.subtotal.toFixed(2)}</td>
                        <td className="p-4 text-left font-mono text-rose-600 font-bold">-{sale.discount_amount.toFixed(2)}</td>
                        <td className="p-4 text-left font-mono">{sale.tax_amount.toFixed(2)}</td>
                        <td className="p-4 text-left font-mono font-black text-slate-800">
                          {sale.total_amount.toFixed(2)} {settings.currency}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. CATEGORIES MANAGEMENT */}
      {activeSubTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Create Category Form (5 Cols) */}
          <div className="lg:col-span-4 bg-white border border-slate-200 p-5 rounded-2xl shadow-sm h-fit">
            <h3 className="text-xs font-bold text-slate-800 mb-4 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-indigo-600" />
              إضافة تصنيف جديد
            </h3>
            <form onSubmit={handleAddCategorySubmit} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-500 mb-1.5 font-bold">اسم التصنيف *</label>
                <input
                  type="text"
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="مثال: مشروبات وغازيات"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1.5 font-bold">وصف وملاحظات</label>
                <textarea
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="وصف مختصر للتصنيف..."
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-indigo-600 text-white font-black py-2.5 px-4 rounded-xl text-xs hover:bg-indigo-700 transition-all flex items-center justify-center gap-1.5 shadow-md shadow-indigo-100 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                حفظ التصنيف وتفعيله
              </button>
            </form>
          </div>

          {/* Categories list (8 Cols) */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-200 bg-slate-50">
              <h3 className="text-xs font-bold text-slate-850">التصنيفات المفعلة حالياً</h3>
            </div>

            {categories.length === 0 ? (
              <div className="p-12 text-center text-slate-400 font-bold text-xs">
                لا توجد تصنيفات معرفة بعد. استخدم الاستمارة باليمين للإضافة.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <th className="p-4 font-bold">اسم التصنيف</th>
                      <th className="p-4 font-bold">الوصف</th>
                      <th className="p-4 font-bold text-center">خيارات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map(cat => (
                      <tr key={cat.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                        <td className="p-4 font-bold text-slate-800">{cat.name}</td>
                        <td className="p-4 text-slate-600">{cat.description || 'بلا وصف'}</td>
                        <td className="p-4 text-center">
                          <button
                            onClick={async () => {
                              if (confirm(`هل أنت متأكد من حذف التصنيف "${cat.name}"؟`)) {
                                await deleteCategory(cat.id);
                              }
                            }}
                            className="p-1.5 hover:bg-slate-100 rounded text-rose-600 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. SUPPLIERS MANAGEMENT */}
      {activeSubTab === 'suppliers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Create Supplier Form */}
          <div className="lg:col-span-4 bg-white border border-slate-200 p-5 rounded-2xl shadow-sm h-fit">
            <h3 className="text-xs font-bold text-slate-800 mb-4 flex items-center gap-1.5">
              <Briefcase className="w-4 h-4 text-indigo-600" />
              إضافة مورد جديد
            </h3>
            <form onSubmit={handleAddSupplierSubmit} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-500 mb-1.5 font-bold">اسم المورد / الشركة *</label>
                <input
                  type="text"
                  required
                  value={supName}
                  onChange={(e) => setSupName(e.target.value)}
                  placeholder="مثال: شركة المراعي المحدودة"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1.5 font-bold">رقم الجوال</label>
                <input
                  type="tel"
                  value={supPhone}
                  onChange={(e) => setSupPhone(e.target.value)}
                  placeholder="05xxxxxxxx"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500 text-left"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1.5 font-bold">البريد الإلكتروني</label>
                <input
                  type="email"
                  value={supEmail}
                  onChange={(e) => setSupEmail(e.target.value)}
                  placeholder="sales@almarai.com"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500 text-left"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1.5 font-bold">العنوان الجغرافي</label>
                <input
                  type="text"
                  value={supAddr}
                  onChange={(e) => setSupAddr(e.target.value)}
                  placeholder="الرياض، السلي..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-indigo-600 text-white font-black py-2.5 px-4 rounded-xl text-xs hover:bg-indigo-700 transition-all flex items-center justify-center gap-1.5 shadow-md shadow-indigo-100 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                حفظ المورد بالنظام
              </button>
            </form>
          </div>

          {/* Suppliers list */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-200 bg-slate-50">
              <h3 className="text-xs font-bold text-slate-850">شركات التوريد المسجلة</h3>
            </div>

            {suppliers.length === 0 ? (
              <div className="p-12 text-center text-slate-400 font-bold text-xs">
                لا يوجد أي مورد مسجل حالياً بالشركاء.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <th className="p-4 font-bold">اسم المورد</th>
                      <th className="p-4 font-bold">رقم الهاتف</th>
                      <th className="p-4 font-bold">البريد الإلكتروني</th>
                      <th className="p-4 font-bold">العنوان</th>
                      <th className="p-4 font-bold text-center">خيارات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {suppliers.map(sup => (
                      <tr key={sup.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                        <td className="p-4 font-bold text-slate-800">{sup.name}</td>
                        <td className="p-4 font-mono text-slate-600">{sup.phone || '--'}</td>
                        <td className="p-4 font-mono text-slate-600">{sup.email || '--'}</td>
                        <td className="p-4 text-slate-500">{sup.address || '--'}</td>
                        <td className="p-4 text-center">
                          <button
                            onClick={async () => {
                              if (confirm(`هل أنت متأكد من حذف المورد "${sup.name}"؟`)) {
                                await deleteSupplier(sup.id);
                              }
                            }}
                            className="p-1.5 hover:bg-slate-100 rounded text-rose-600 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. CUSTOMERS MANAGEMENT */}
      {activeSubTab === 'customers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Create Customer Form */}
          <div className="lg:col-span-4 bg-white border border-slate-200 p-5 rounded-2xl shadow-sm h-fit">
            <h3 className="text-xs font-bold text-slate-800 mb-4 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-indigo-600" />
              إضافة عميل جديد
            </h3>
            <form onSubmit={handleAddCustomerSubmit} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-500 mb-1.5 font-bold">اسم العميل الثلاثي *</label>
                <input
                  type="text"
                  required
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                  placeholder="أدخل الاسم بالكامل..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1.5 font-bold">رقم الجوال</label>
                <input
                  type="tel"
                  value={custPhone}
                  onChange={(e) => setCustPhone(e.target.value)}
                  placeholder="05xxxxxxxx"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none text-left focus:border-indigo-500"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1.5 font-bold">البريد الإلكتروني</label>
                <input
                  type="email"
                  value={custEmail}
                  onChange={(e) => setCustEmail(e.target.value)}
                  placeholder="client@mail.com"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none text-left focus:border-indigo-500"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1.5 font-bold">العنوان السكني</label>
                <input
                  type="text"
                  value={custAddr}
                  onChange={(e) => setCustAddr(e.target.value)}
                  placeholder="الرياض، حي النرجس..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-indigo-600 text-white font-black py-2.5 px-4 rounded-xl text-xs hover:bg-indigo-700 transition-all flex items-center justify-center gap-1.5 shadow-md shadow-indigo-100 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                حفظ العميل وتفعيل نظام الولاء
              </button>
            </form>
          </div>

          {/* Customers list */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-200 bg-slate-50">
              <h3 className="text-xs font-bold text-slate-850">العملاء ونقاط الولاء التراكمية</h3>
            </div>

            {customers.length === 0 ? (
              <div className="p-12 text-center text-slate-400 font-bold text-xs">
                لا يوجد أي عملاء مسجلين بنظام الولاء حالياً.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <th className="p-4 font-bold">اسم العميل</th>
                      <th className="p-4 font-bold">رقم الهاتف</th>
                      <th className="p-4 font-bold">العنوان</th>
                      <th className="p-4 font-bold text-center">نقاط الولاء</th>
                      <th className="p-4 font-bold text-center">خيارات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.map(cust => (
                      <tr key={cust.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                        <td className="p-4 font-bold text-slate-800">{cust.name}</td>
                        <td className="p-4 font-mono text-slate-600">{cust.phone || '--'}</td>
                        <td className="p-4 text-slate-500">{cust.address || '--'}</td>
                        <td className="p-4 text-center font-mono font-bold text-indigo-600">
                          {cust.loyalty_points || 0} نقطة
                        </td>
                        <td className="p-4 text-center">
                          <button
                            onClick={async () => {
                              if (confirm(`هل أنت متأكد من حذف العميل "${cust.name}"؟`)) {
                                await deleteCustomer(cust.id);
                              }
                            }}
                            className="p-1.5 hover:bg-slate-100 rounded text-rose-600 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. WAREHOUSES MANAGEMENT */}
      {activeSubTab === 'warehouses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Create Warehouse Form */}
          <div className="lg:col-span-4 bg-white border border-slate-200 p-5 rounded-2xl shadow-sm h-fit">
            <h3 className="text-xs font-bold text-slate-800 mb-4 flex items-center gap-1.5">
              <Building className="w-4 h-4 text-indigo-600" />
              إضافة مخزن / مستودع جديد
            </h3>
            <form onSubmit={handleAddWarehouseSubmit} className="space-y-4">
              <div>
                <label className="block text-xs text-slate-500 mb-1.5 font-bold">اسم المخزن *</label>
                <input
                  type="text"
                  required
                  value={whName}
                  onChange={(e) => setWhName(e.target.value)}
                  placeholder="مثال: مستودع جدة الرئيسي"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1.5 font-bold">الموقع الجغرافي</label>
                <input
                  type="text"
                  value={whLoc}
                  onChange={(e) => setWhLoc(e.target.value)}
                  placeholder="المنطقة الصناعية..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1.5 font-bold">أمين المستودع المسؤول</label>
                <input
                  type="text"
                  value={whManager}
                  onChange={(e) => setWhManager(e.target.value)}
                  placeholder="اسم الشخص المسؤول عن العهدة..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-indigo-600 text-white font-black py-2.5 px-4 rounded-xl text-xs hover:bg-indigo-700 transition-all flex items-center justify-center gap-1.5 shadow-md shadow-indigo-100 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                حفظ وإدراج المستودع
              </button>
            </form>
          </div>

          {/* Warehouses list */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-200 bg-slate-50">
              <h3 className="text-xs font-bold text-slate-850">قائمة المستودعات المعتمدة</h3>
            </div>

            {warehouses.length === 0 ? (
              <div className="p-12 text-center text-slate-400 font-bold text-xs">
                لا توجد مستودعات مضافة بعد بالنظام.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <th className="p-4 font-bold">اسم المستودع</th>
                      <th className="p-4 font-bold">الموقع الجغرافي</th>
                      <th className="p-4 font-bold">أمين المستودع</th>
                      <th className="p-4 font-bold text-center">خيارات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {warehouses.map(wh => (
                      <tr key={wh.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                        <td className="p-4 font-bold text-slate-800">{wh.name}</td>
                        <td className="p-4 text-slate-600">{wh.location || '--'}</td>
                        <td className="p-4 text-slate-600">{wh.manager || '--'}</td>
                        <td className="p-4 text-center">
                          <button
                            onClick={async () => {
                              if (confirm(`هل أنت متأكد من حذف المستودع "${wh.name}"؟`)) {
                                await deleteWarehouse(wh.id);
                              }
                            }}
                            className="p-1.5 hover:bg-slate-100 rounded text-rose-600 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
};
