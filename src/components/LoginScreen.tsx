import React, { useState } from 'react';
import { usePOS } from '../context/POSContext';
import { Database, Key, Shield, User, Info, ArrowLeft, RefreshCw, CheckCircle } from 'lucide-react';

export const LoginScreen: React.FC = () => {
  const { login, signup, isConnected, dbConfig, setDBConfig, isSupabaseLoading, disconnectDB } = usePOS();
  
  const [activeTab, setActiveTab] = useState<'login' | 'setup_db'>('login');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'super_admin' | 'cashier'>('super_admin');
  const [name, setName] = useState('');
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Setup Db form state
  const [url, setUrl] = useState(dbConfig?.supabaseUrl || '');
  const [anonKey, setAnonKey] = useState(dbConfig?.supabaseAnonKey || '');
  const [testingConnection, setTestingConnection] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email) {
      setError('الرجاء إدخال البريد الإلكتروني');
      return;
    }

    try {
      if (isRegisterMode) {
        if (!name) {
          setError('الرجاء إدخال اسم المستخدم');
          return;
        }
        const signupSuccess = await signup(name, email, role);
        if (signupSuccess) {
          setSuccess('تم إنشاء الحساب بنجاح! يمكنك الآن تسجيل الدخول.');
          setIsRegisterMode(false);
          setEmail('');
          setName('');
        } else {
          setError('فشل إنشاء الحساب. قد يكون الحساب موجوداً بالفعل.');
        }
      } else {
        const loginSuccess = await login(email, role);
        if (!loginSuccess) {
          setError('البريد الإلكتروني غير مسجل، أو الحساب غير نشط. إذا كنت تسجل لأول مرة وتستخدم قاعدة بيانات فارغة، قم بتسجيل الدخول كـ Super Admin وسيتم إنشاء حسابك تلقائياً.');
        }
      }
    } catch (e: any) {
      setError(e.message || 'حدث خطأ أثناء تسجيل الدخول');
    }
  };

  const handleDBSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setTestingConnection(true);

    if (!url || !anonKey) {
      setError('الرجاء ملء حقول رابط قاعدة البيانات ومفتاح الوصول (API Key)');
      setTestingConnection(false);
      return;
    }

    try {
      const success = await setDBConfig({ supabaseUrl: url.trim(), supabaseAnonKey: anonKey.trim() });
      if (success) {
        setSuccess('تم الاتصال بقاعدة بيانات Supabase بنجاح! جميع الجداول مهيأة للعمل.');
        setTimeout(() => {
          setActiveTab('login');
          setSuccess('');
        }, 1500);
      } else {
        setError('فشل الاتصال بقاعدة البيانات. تأكد من صحة الرابط والمفتاح وملاءمة جدار الحماية.');
      }
    } catch (err) {
      setError('حدث خطأ أثناء محاولة الاتصال بقاعدة البيانات.');
    } finally {
      setTestingConnection(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center p-4 text-slate-800 font-sans selection:bg-indigo-500 selection:text-white" dir="rtl">
      {/* Decorative gradient glowing spots */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden relative z-10">
        
        {/* Upper Brand Card Header */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-950 p-8 text-center border-b border-slate-800 relative text-white">
          <div className="absolute top-4 right-4 flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-full ${isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400 animate-pulse'}`} />
            <span className="text-xs text-slate-400 font-mono">
              {isConnected ? 'متصل بـ Supabase' : 'نمط الذاكرة المؤقتة'}
            </span>
          </div>

          <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-indigo-500/30">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            PRIME POS <span className="text-indigo-400">| برايم</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-sans">
            نظام الكاشير وإدارة المبيعات السحابي الاحترافي
          </p>
        </div>

        {/* Tab switchers */}
        <div className="flex border-b border-slate-200">
          <button
            onClick={() => { setActiveTab('login'); setError(''); setSuccess(''); }}
            className={`flex-1 py-3.5 text-xs font-bold transition-all ${
              activeTab === 'login'
                ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/20'
                : 'text-slate-400 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            بوابة تسجيل الدخول
          </button>
          <button
            onClick={() => { setActiveTab('setup_db'); setError(''); setSuccess(''); }}
            className={`flex-1 py-3.5 text-xs font-bold transition-all ${
              activeTab === 'setup_db'
                ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/20'
                : 'text-slate-400 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            إعداد قاعدة البيانات
          </button>
        </div>

        {/* Content Body */}
        <div className="p-8 bg-white">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs flex items-start gap-2.5 leading-relaxed">
              <Info className="w-4 h-4 shrink-0 text-red-500 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-start gap-2.5 leading-relaxed">
              <CheckCircle className="w-4 h-4 shrink-0 text-emerald-500 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          {activeTab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-5">
              {isRegisterMode && (
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-2">اسم المستخدم بالكامل</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="أدخل الاسم الثلاثي"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-slate-800 text-sm focus:outline-none focus:border-indigo-500 transition-colors"
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-2">البريد الإلكتروني</label>
                <div className="relative">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@primepos.com"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-slate-800 text-sm focus:outline-none focus:border-indigo-500 transition-colors text-left"
                    dir="ltr"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-2">صلاحية المستخدم</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole('super_admin')}
                    className={`py-3 px-4 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                      role === 'super_admin'
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-600 shadow-sm shadow-indigo-500/5'
                        : 'border-slate-200 bg-slate-50 text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    Super Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('cashier')}
                    className={`py-3 px-4 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                      role === 'cashier'
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-600 shadow-sm shadow-indigo-500/5'
                        : 'border-slate-200 bg-slate-50 text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" />
                    كاشير (مبيعات)
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-indigo-200 text-sm mt-2 flex items-center justify-center gap-2"
              >
                <Key className="w-4 h-4" />
                {isRegisterMode ? 'إنشاء حساب مستخدم جديد' : 'تسجيل الدخول الآمن'}
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsRegisterMode(!isRegisterMode);
                    setError('');
                    setSuccess('');
                  }}
                  className="text-xs text-indigo-600 hover:text-indigo-700 font-bold underline underline-offset-4"
                >
                  {isRegisterMode ? 'لديك حساب بالفعل؟ سجل دخولك' : 'تسجيل حساب مستخدم جديد بالنظام'}
                </button>
              </div>

              {!isConnected && (
                <div className="mt-6 p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-800 leading-relaxed">
                  <p className="font-bold mb-1">💡 تنبيه إعدادات المطور:</p>
                  يتم تشغيل النظام حالياً بنمط الذاكرة السريعة (In-Memory). البيانات لا تُحفظ عند تحديث الصفحة. يرجى إعداد الاتصال بـ Supabase من علامة التبويب أعلاه لحفظ دائم ومستمر لقاعدة البيانات السحابية.
                </div>
              )}
            </form>
          ) : (
            <form onSubmit={handleDBSetupSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-2">رابط مشروع Supabase URL</label>
                <input
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://xxxxxx.supabase.co"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-slate-800 text-xs focus:outline-none focus:border-indigo-500 transition-colors text-left"
                  dir="ltr"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 mb-2">مفتاح الوصول العام Anon Key</label>
                <textarea
                  value={anonKey}
                  onChange={(e) => setAnonKey(e.target.value)}
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  rows={3}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 text-slate-800 text-xs focus:outline-none focus:border-indigo-500 transition-colors text-left font-mono"
                  dir="ltr"
                  required
                />
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-500 leading-relaxed space-y-1">
                <p className="font-bold text-slate-700">📌 طريقة الربط بقاعدة بياناتك الخاصة:</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>أنشئ مشروعاً مجانياً على Supabase.</li>
                  <li>انسخ رابط المشروع ومفتاح Anon ولصقهما بالأعلى.</li>
                  <li>انسخ كود SQL من قسم الإعدادات وشغله في نافذة SQL Editor لإنشاء الجداول والربط التلقائي.</li>
                </ul>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    disconnectDB();
                    setSuccess('تم تصفير وإلغاء الاتصال بنجاح. النظام يعمل الآن بالذاكرة المؤقتة.');
                  }}
                  className="flex-1 border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-700 text-xs font-medium py-3 rounded-xl transition-all"
                >
                  إلغاء الاتصال الحالي
                </button>
                <button
                  type="submit"
                  disabled={testingConnection || isSupabaseLoading}
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition-all text-xs flex items-center justify-center gap-1.5 shadow-md shadow-indigo-150"
                >
                  {testingConnection ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Database className="w-3.5 h-3.5" />
                  )}
                  {testingConnection ? 'جاري التحقق...' : 'حفظ واختبار الاتصال'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
