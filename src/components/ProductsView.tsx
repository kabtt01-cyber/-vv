import React, { useState } from 'react';
import { usePOS } from '../context/POSContext';
import { Product } from '../types';
import {
  Plus,
  Edit2,
  Trash2,
  Search,
  Tag,
  Boxes,
  Percent,
  Check,
  AlertTriangle,
  Layers,
  ShoppingBag,
  Database,
  Building,
  DollarSign
} from 'lucide-react';

export const ProductsView: React.FC = () => {
  const {
    products,
    categories,
    suppliers,
    warehouses,
    addProduct,
    updateProduct,
    deleteProduct,
    settings,
    currentUser
  } = usePOS();

  // Selected item for Edit or Form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [barcode, setBarcode] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [unit, setUnit] = useState('قطعة');
  const [supplierId, setSupplierId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('0');
  const [sellingPrice, setSellingPrice] = useState('0');
  const [stockQuantity, setStockQuantity] = useState('0');
  const [minStock, setMinStock] = useState('5');
  const [taxRate, setTaxRate] = useState('15');
  const [discountRate, setDiscountRate] = useState('0');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<'نشط' | 'موقف'>('نشط');

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const openAddForm = () => {
    setEditingId(null);
    setName('');
    // Auto-generate code if empty for ease of use
    setCode(`PRD-${Math.floor(100000 + Math.random() * 900000)}`);
    setBarcode('');
    setImageUrl('');
    setCategoryId(categories[0]?.id || '');
    setUnit('قطعة');
    setSupplierId(suppliers[0]?.id || '');
    setWarehouseId(warehouses[0]?.id || '');
    setPurchasePrice('0');
    setSellingPrice('0');
    setStockQuantity('0');
    setMinStock('5');
    setTaxRate('15');
    setDiscountRate('0');
    setDescription('');
    setStatus('نشط');
    setShowForm(true);
  };

  const openEditForm = (prod: Product) => {
    setEditingId(prod.id);
    setName(prod.name);
    setCode(prod.code);
    setBarcode(prod.barcode || '');
    setImageUrl(prod.image_url || '');
    setCategoryId(prod.category_id || '');
    setUnit(prod.unit);
    setSupplierId(prod.supplier_id || '');
    setWarehouseId(prod.warehouse_id || '');
    setPurchasePrice(prod.purchase_price.toString());
    setSellingPrice(prod.selling_price.toString());
    setStockQuantity(prod.stock_quantity.toString());
    setMinStock(prod.min_stock.toString());
    setTaxRate(prod.tax_rate.toString());
    setDiscountRate(prod.discount_rate.toString());
    setDescription(prod.description || '');
    setStatus(prod.status);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name || !code) {
      alert('الرجاء تعبئة اسم المنتج وكود الصنف');
      return;
    }

    // Check duplicate code (excluding current editing item)
    const duplicate = products.find(p => p.code.trim() === code.trim() && p.id !== editingId);
    if (duplicate) {
      alert('كود الصنف مكرر بالنظام! الرجاء إدخال كود فريد.');
      return;
    }

    const payload: Omit<Product, 'id'> = {
      name,
      code: code.trim(),
      barcode: barcode.trim(),
      image_url: imageUrl.trim() || undefined,
      category_id: categoryId || undefined,
      unit,
      supplier_id: supplierId || undefined,
      warehouse_id: warehouseId || undefined,
      purchase_price: parseFloat(purchasePrice) || 0,
      selling_price: parseFloat(sellingPrice) || 0,
      stock_quantity: parseInt(stockQuantity) || 0,
      min_stock: parseInt(minStock) || 0,
      tax_rate: parseFloat(taxRate) || 0,
      discount_rate: parseFloat(discountRate) || 0,
      description,
      status
    };

    let success = false;
    if (editingId) {
      success = await updateProduct(editingId, payload);
    } else {
      success = await addProduct(payload);
    }

    if (success) {
      setShowForm(false);
      setEditingId(null);
    } else {
      alert('فشل حفظ الصنف. تحقق من سلامة الاتصال بـ Supabase.');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('هل أنت متأكد من حذف هذا الصنف بالكامل من النظام؟ لا يمكن التراجع عن هذا الإجراء.')) {
      const success = await deleteProduct(id);
      if (!success) {
        alert('حدث خطأ أثناء محاولة حذف المنتج.');
      }
    }
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.barcode && p.barcode.includes(searchTerm));
    const matchesCategory = categoryFilter === 'all' || p.category_id === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6 font-sans selection:bg-indigo-500 selection:text-white" dir="rtl">
      
      {/* Upper Action Bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          {/* Search */}
          <div className="relative w-full sm:w-64">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="ابحث باسم المنتج أو الباركود..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-9 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
            />
            <Search className="absolute right-3 top-2.5 w-4 h-4 text-slate-400" />
          </div>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full sm:w-48 bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-xl py-2 px-3 focus:outline-none focus:border-indigo-500"
          >
            <option value="all">كل التصنيفات</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </div>

        {/* Create Product Button */}
        {currentUser?.role === 'super_admin' && (
          <button
            onClick={openAddForm}
            className="w-full md:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md shadow-indigo-100 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 text-white" />
            إضافة صنف جديد للرفوف
          </button>
        )}
      </div>

      {/* Main product catalog list */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <Boxes className="w-4 h-4 text-indigo-600" />
            <h3 className="text-xs font-bold text-slate-800 font-bold">الأصناف المسجلة بالنظام</h3>
          </div>
          <span className="text-[10px] text-slate-500 font-mono">الإجمالي: {filteredProducts.length} منتجات</span>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="p-12 text-center text-slate-400 flex flex-col items-center justify-center">
            <ShoppingBag className="w-12 h-12 text-slate-300 mb-3" />
            <p className="text-sm font-bold text-slate-600">لم يتم العثور على أي منتج.</p>
            <p className="text-xs text-slate-400 mt-1">
              {products.length === 0 ? 'ابدأ بإضافة أول صنف من خلال زر الإضافة بالأعلى!' : 'حاول تعديل خيارات البحث والفلترة.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <th className="p-4 font-bold">الصورة / الصنف</th>
                  <th className="p-4 font-bold">كود / باركود</th>
                  <th className="p-4 font-bold">التصنيف</th>
                  <th className="p-4 font-bold text-center">الوحدة</th>
                  <th className="p-4 font-bold text-left">سعر الشراء</th>
                  <th className="p-4 font-bold text-left">سعر البيع</th>
                  <th className="p-4 font-bold text-center">المخزون الحالي</th>
                  <th className="p-4 font-bold text-center">الحالة</th>
                  {currentUser?.role === 'super_admin' && <th className="p-4 font-bold text-center">خيارات</th>}
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map(prod => {
                  const cat = categories.find(c => c.id === prod.category_id);
                  const isLowStock = prod.stock_quantity <= prod.min_stock;

                  return (
                    <tr key={prod.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                            {prod.image_url ? (
                              <img src={prod.image_url} alt={prod.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            ) : (
                              <Tag className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                          <div>
                            <p className="font-bold text-slate-800">{prod.name}</p>
                            {prod.description && <p className="text-[10px] text-slate-400 truncate max-w-[200px]">{prod.description}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="p-4 font-mono text-[11px] space-y-0.5">
                        <div className="text-slate-700">كود: {prod.code}</div>
                        {prod.barcode && <div className="text-slate-400">باركود: {prod.barcode}</div>}
                      </td>
                      <td className="p-4">
                        <span className="bg-slate-100 border border-slate-200 text-slate-600 px-2.5 py-1 rounded-md text-[10px] font-bold">
                          {cat?.name || 'غير مصنف'}
                        </span>
                      </td>
                      <td className="p-4 text-center text-slate-600 font-bold">{prod.unit}</td>
                      <td className="p-4 text-left font-mono font-bold text-rose-600">
                        {prod.purchase_price.toFixed(2)} {settings.currency}
                      </td>
                      <td className="p-4 text-left font-mono font-black text-emerald-600">
                        {prod.selling_price.toFixed(2)} {settings.currency}
                      </td>
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <span className={`font-mono font-bold text-xs ${isLowStock ? 'text-rose-600' : 'text-slate-800'}`}>
                            {prod.stock_quantity}
                          </span>
                          {isLowStock && (
                            <AlertTriangle className="w-3.5 h-3.5 text-rose-500 animate-pulse" title="مخزون منخفض!" />
                          )}
                        </div>
                      </td>
                      <td className="p-4 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black ${
                          prod.status === 'نشط'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border border-slate-200'
                        }`}>
                          {prod.status}
                        </span>
                      </td>
                      {currentUser?.role === 'super_admin' && (
                        <td className="p-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => openEditForm(prod)}
                              className="p-1.5 hover:bg-slate-100 rounded-lg text-indigo-600 transition-all cursor-pointer"
                              title="تعديل"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(prod.id)}
                              className="p-1.5 hover:bg-slate-100 rounded-lg text-rose-600 transition-all cursor-pointer"
                              title="حذف"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE / EDIT SLIDE OVERLAY FORM */}
      {showForm && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-end z-50 p-4 transition-all">
          <div className="bg-white border-l border-slate-200 rounded-2xl w-full max-w-2xl h-full max-h-[95vh] overflow-hidden flex flex-col p-6 relative shadow-2xl text-slate-800">
            <button
              onClick={() => setShowForm(false)}
              className="absolute top-4 left-4 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <Trash2 className="w-5 h-5 rotate-45" />
            </button>

            <h3 className="text-base font-bold text-slate-800 mb-6 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Boxes className="w-5 h-5 text-indigo-600" />
              {editingId ? 'تعديل بيانات الصنف الحالي' : 'إضافة صنف جديد لـ Prime POS'}
            </h3>

            {/* Form Scroll Container */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto space-y-4 pr-1 mb-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Product Name */}
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-500 mb-1.5 font-bold">اسم الصنف بالكامل *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: حليب المراعي كامل الدسم 1 لتر"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Unique Code */}
                <div>
                  <label className="block text-xs text-slate-500 mb-1.5 font-bold">كود الصنف (الرمز التعريفي الفريد) *</label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="مثال: MIL-101"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500 text-left font-mono"
                    dir="ltr"
                  />
                </div>

                {/* Barcode */}
                <div>
                  <label className="block text-xs text-slate-500 mb-1.5 font-bold">الباركود (مسح بالماسح الضوئي)</label>
                  <input
                    type="text"
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    placeholder="مثال: 6281001234567"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500 text-left font-mono"
                    dir="ltr"
                  />
                </div>

                {/* Image URL */}
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-500 mb-1.5 font-bold">رابط صورة الصنف (URL مباشر)</label>
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://images.unsplash.com/photo-xxx"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500 text-left"
                    dir="ltr"
                  />
                </div>

                {/* Category Selection */}
                <div>
                  <label className="block text-xs text-slate-500 mb-1.5 font-bold">تصنيف المنتج</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-xl py-2 px-3 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">-- اختر التصنيف --</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                {/* Measurement Unit */}
                <div>
                  <label className="block text-xs text-slate-500 mb-1.5 font-bold">وحدة القياس</label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-xl py-2 px-3 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="قطعة">قطعة (Pcs)</option>
                    <option value="كيلو">كيلو جرام (Kg)</option>
                    <option value="لتر">لتر (Ltr)</option>
                    <option value="متر">متر (Mtr)</option>
                    <option value="صندوق">صندوق (Box)</option>
                  </select>
                </div>

                {/* Supplier selection */}
                <div>
                  <label className="block text-xs text-slate-500 mb-1.5 font-bold">المورد الرئيسي</label>
                  <select
                    value={supplierId}
                    onChange={(e) => setSupplierId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-xl py-2 px-3 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">-- اختر المورد --</option>
                    {suppliers.map(sup => (
                      <option key={sup.id} value={sup.id}>{sup.name}</option>
                    ))}
                  </select>
                </div>

                {/* Warehouse selection */}
                <div>
                  <label className="block text-xs text-slate-500 mb-1.5 font-bold">المستودع / المخزن</label>
                  <select
                    value={warehouseId}
                    onChange={(e) => setWarehouseId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 text-slate-700 text-xs rounded-xl py-2 px-3 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="">-- اختر المخزن --</option>
                    {warehouses.map(wh => (
                      <option key={wh.id} value={wh.id}>{wh.name}</option>
                    ))}
                  </select>
                </div>

                {/* Purchase Price */}
                <div>
                  <label className="block text-xs text-slate-500 mb-1.5 font-bold">سعر تكلفة الشراء *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none font-mono focus:border-indigo-500"
                  />
                </div>

                {/* Selling Price */}
                <div>
                  <label className="block text-xs text-slate-500 mb-1.5 font-bold">سعر البيع للجمهور *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none font-mono focus:border-indigo-500"
                  />
                </div>

                {/* Stock Quantity */}
                <div>
                  <label className="block text-xs text-slate-500 mb-1.5 font-bold">الكمية الأولية بالمخزن *</label>
                  <input
                    type="number"
                    required
                    value={stockQuantity}
                    onChange={(e) => setStockQuantity(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none font-mono focus:border-indigo-500"
                  />
                </div>

                {/* Minimum Stock */}
                <div>
                  <label className="block text-xs text-slate-500 mb-1.5 font-bold">حد التنبيه الأدنى للمخزون *</label>
                  <input
                    type="number"
                    required
                    value={minStock}
                    onChange={(e) => setMinStock(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none font-mono focus:border-indigo-500"
                  />
                </div>

                {/* Tax level */}
                <div>
                  <label className="block text-xs text-slate-500 mb-1.5 font-bold">نسبة الضريبة الفعالة (%)</label>
                  <input
                    type="number"
                    required
                    value={taxRate}
                    onChange={(e) => setTaxRate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none font-mono focus:border-indigo-500"
                  />
                </div>

                {/* Product Discount */}
                <div>
                  <label className="block text-xs text-slate-500 mb-1.5 font-bold">خصم الصنف المباشر (%)</label>
                  <input
                    type="number"
                    required
                    value={discountRate}
                    onChange={(e) => setDiscountRate(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none font-mono focus:border-indigo-500"
                  />
                </div>

                {/* Status Selection */}
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-500 mb-1.5 font-bold">حالة تفعيل الصنف</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setStatus('نشط')}
                      className={`py-2 px-4 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        status === 'نشط'
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'
                      }`}
                    >
                      نشط (متاح للبيع)
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatus('موقف')}
                      className={`py-2 px-4 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        status === 'موقف'
                          ? 'border-rose-500 bg-rose-50 text-rose-700'
                          : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100'
                      }`}
                    >
                      موقف (مخفي مؤقتاً)
                    </button>
                  </div>
                </div>

                {/* Description */}
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-500 mb-1.5 font-bold">وصف وملاحظات إضافية</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="مثال: يرجى حفظه مبرداً دائماً"
                    rows={3}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>

              </div>
              
              <button
                type="submit"
                className="w-full bg-indigo-600 text-white font-black py-3 rounded-xl hover:bg-indigo-700 text-xs transition-all mt-4 cursor-pointer"
              >
                {editingId ? 'حفظ التحديثات ونشرها مباشرة' : 'حفظ الصنف الجديد ونشره مباشرة لـ الكاشير'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
