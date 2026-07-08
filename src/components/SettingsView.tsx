import React, { useState } from 'react';
import { usePOS } from '../context/POSContext';
import { SUPABASE_SQL_SCHEMA } from '../lib/supabase';
import {
  Settings,
  Percent,
  Coins,
  Check,
  RefreshCw,
  Copy,
  Download,
  Upload,
  Database,
  Trash2,
  Info,
  Plus,
  Sliders
} from 'lucide-react';

export const SettingsView: React.FC = () => {
  const {
    settings,
    updateSettings,
    isConnected,
    dbConfig,
    disconnectDB,
    taxes,
    addTax,
    deleteTax,
    discounts,
    addDiscount,
    deleteDiscount,
    paymentMethods,
    addPaymentMethod,
    deletePaymentMethod,
    products,
    categories,
    sales,
    suppliers,
    customers,
    warehouses
  } = usePOS();

  // Settings form states
  const [storeName, setStoreName] = useState(settings.store_name);
  const [storePhone, setStorePhone] = useState(settings.store_phone || '');
  const [storeAddress, setStoreAddress] = useState(settings.store_address || '');
  const [currency, setCurrency] = useState(settings.currency);
  const [taxNumber, setTaxNumber] = useState(settings.tax_number || '');
  const [receiptFooter, setReceiptFooter] = useState(settings.receipt_footer || '');

  // Tax form
  const [newTaxName, setNewTaxName] = useState('');
  const [newTaxRate, setNewTaxRate] = useState('15');

  // Discount form
  const [newDiscName, setNewDiscName] = useState('');
  const [newDiscRate, setNewDiscRate] = useState('10');
  const [newDiscType, setNewDiscType] = useState<'percentage' | 'fixed'>('percentage');

  // Payment form
  const [newPayName, setNewPayName] = useState('');

  // Save general settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await updateSettings({
      store_name: storeName,
      store_phone: storePhone,
      store_address: storeAddress,
      currency,
      tax_number: taxNumber,
      receipt_footer: receiptFooter
    });
    if (success) {
      alert('تم حفظ إعدادات الفاتورة والمتجر بنجاح!');
    }
  };

  // Add tax
  const handleAddTax = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaxName) return;
    const success = await addTax({
      name: newTaxName,
      rate: parseFloat(newTaxRate) || 0,
      active: true
    });
    if (success) {
      setNewTaxName('');
      setNewTaxRate('15');
    }
  };

  // Add discount
  const handleAddDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDiscName) return;
    const success = await addDiscount({
      name: newDiscName,
      rate: parseFloat(newDiscRate) || 0,
      type: newDiscType,
      active: true
    });
    if (success) {
      setNewDiscName('');
      setNewDiscRate('10');
    }
  };

  // Add payment method
  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPayName) return;
    const success = await addPaymentMethod({
      name: newPayName,
      active: true
    });
    if (success) {
      setNewPayName('');
    }
  };

  // Copy Schema helper
  const [copied, setCopied] = useState(false);
  const handleCopySchema = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Backup downloader
  const handleDownloadBackup = () => {
    const backupData = {
      timestamp: new Date().toISOString(),
      store: settings,
      products,
      categories,
      sales,
      suppliers,
      customers,
      warehouses,
      taxes,
      discounts,
      paymentMethods
    };

    const str = JSON.stringify(backupData, null, 2);
    const blob = new Blob([str], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `PrimePOS_Full_Backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 font-sans selection:bg-indigo-100 selection:text-indigo-900" dir="rtl">
      
      {/* 1. General Store Settings Form (6 Cols) */}
      <div className="xl:col-span-6 space-y-6">
        <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm">
          <h3 className="text-xs font-bold text-slate-800 mb-5 flex items-center gap-2">
            <Settings className="w-4 h-4 text-indigo-600" />
            تخصيص هوية المتجر وبيانات الفاتورة الضريبية
          </h3>

          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">اسم المتجر / المؤسسة *</label>
                <input
                  type="text"
                  required
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">الرقم الضريبي (إن وجد)</label>
                <input
                  type="text"
                  value={taxNumber}
                  onChange={(e) => setTaxNumber(e.target.value)}
                  placeholder="3000xxxxxxxxx"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500 text-left font-mono"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">رقم الهاتف للاتصال</label>
                <input
                  type="tel"
                  value={storePhone}
                  onChange={(e) => setStorePhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500 text-left"
                  dir="ltr"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1.5">العملة الافتراضية للبيع</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 text-slate-800 text-xs rounded-xl py-2 px-3 focus:outline-none focus:border-indigo-500"
                >
                  <option value="SAR">ريال سعودي (SAR)</option>
                  <option value="AED">درهم إماراتي (AED)</option>
                  <option value="EGP">جنيه مصري (EGP)</option>
                  <option value="USD">دولار أمريكي (USD)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-500 mb-1.5">العنوان الجغرافي للمحل</label>
                <input
                  type="text"
                  value={storeAddress}
                  onChange={(e) => setStoreAddress(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-500 mb-1.5">تذييل الفاتورة (رسالة شكر أو سياسة الاسترجاع)</label>
                <textarea
                  value={receiptFooter}
                  onChange={(e) => setReceiptFooter(e.target.value)}
                  rows={2}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-2.5 rounded-xl text-xs transition-all mt-2 shadow-md shadow-indigo-100 cursor-pointer"
            >
              حفظ إعدادات الهوية والتذييل
            </button>
          </form>
        </div>

        {/* Taxes & Discounts lists */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm">
          <h3 className="text-xs font-bold text-slate-800 mb-4">الضرائب المتاحة للفواتير</h3>
          <form onSubmit={handleAddTax} className="flex gap-2 mb-4">
            <input
              type="text"
              required
              value={newTaxName}
              onChange={(e) => setNewTaxName(e.target.value)}
              placeholder="اسم الضريبة (مثال: القيمة المضافة)"
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none focus:border-indigo-500"
            />
            <input
              type="number"
              required
              value={newTaxRate}
              onChange={(e) => setNewTaxRate(e.target.value)}
              className="w-20 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-slate-800 text-xs focus:outline-none font-mono focus:border-indigo-500"
            />
            <button
              type="submit"
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-4 rounded-xl text-xs border border-slate-200 cursor-pointer"
            >
              إضافة
            </button>
          </form>

          {taxes.length > 0 && (
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {taxes.map(t => (
                <div key={t.id} className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600">
                  <span className="text-slate-700 font-bold">{t.name} ({t.rate}%)</span>
                  <button
                    onClick={() => deleteTax(t.id)}
                    className="text-rose-600 hover:text-rose-700 font-bold transition-colors cursor-pointer"
                  >
                    حذف
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 2. SQL Schema Copier & Cloud DB settings (6 Cols) */}
      <div className="xl:col-span-6 space-y-6">
        
        {/* Database backup & Clear Controls */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm space-y-4">
          <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2">
            <Database className="w-4 h-4 text-indigo-600" />
            إدارة النسخ الاحتياطي والبيانات
          </h3>

          <p className="text-xs text-slate-650 leading-relaxed font-medium">
            يمكنك تحميل نسخة احتياطية محلية كاملة من جميع بياناتك (أصناف، موردين، عملاء، مبيعات) بصيغة ملف مشفر، لاستعادته في أي وقت أو لتصدير التقارير.
          </p>

          <div className="flex gap-3">
            <button
              onClick={handleDownloadBackup}
              className="flex-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              تحميل نسخة احتياطية (JSON)
            </button>
            
            <button
              onClick={() => {
                if (confirm('تنبيه! هل تريد فعلاً تصفير قاعدة البيانات وإلغاء الاتصال الحالي بـ Supabase؟ سيتم حذف جميع الفهارس المؤقتة.')) {
                  disconnectDB();
                  alert('تم إعادة تهيئة قاعدة البيانات بنجاح!');
                }
              }}
              className="flex-1 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-bold py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              تصفير وإعادة التهيئة
            </button>
          </div>
        </div>

        {/* Supabase SQL Copier */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm flex flex-col h-[400px]">
          <div className="flex items-center justify-between mb-3 shrink-0">
            <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-indigo-600" />
              SQL Schema Editor (Supabase)
            </h3>
            <button
              onClick={handleCopySchema}
              className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[10px] text-slate-600 font-bold py-1.5 px-2.5 rounded-lg flex items-center gap-1 transition-all cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              {copied ? 'تم النسخ!' : 'نسخ الكود'}
            </button>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[10px] text-slate-650 leading-relaxed shrink-0 mb-3 space-y-1">
            <p className="font-bold text-indigo-700">📋 الخطوات لتفعيل قاعدة البيانات السحابية الحقيقية:</p>
            <ol className="list-decimal list-inside space-y-0.5 text-slate-500 font-medium">
              <li>افتح لوحة تحكم مشروعك في <span className="font-mono text-indigo-600 font-bold">Supabase</span>.</li>
              <li>انقر على قسم <span className="font-bold text-slate-700">SQL Editor</span> في القائمة الجانبية.</li>
              <li>أنشئ استعلاماً جديداً (New Query) ثم الصق الكود المنسوخ من المربع بالأسفل واضغط <span className="font-bold text-slate-700">Run</span>.</li>
            </ol>
          </div>

          <div className="flex-1 bg-slate-50 border border-slate-200 rounded-xl overflow-hidden relative p-3">
            <textarea
              readOnly
              value={SUPABASE_SQL_SCHEMA}
              className="w-full h-full bg-transparent text-[10px] font-mono text-slate-700 focus:outline-none resize-none overflow-y-auto"
            />
          </div>
        </div>

      </div>

    </div>
  );
};
