import React, { useState } from 'react';
import { POSProvider, usePOS } from './context/POSContext';
import { LoginScreen } from './components/LoginScreen';
import { CashierView } from './components/CashierView';
import { ProductsView } from './components/ProductsView';
import { AdminDashboard } from './components/AdminDashboard';
import { SettingsView } from './components/SettingsView';
import {
  ShoppingCart,
  Boxes,
  TrendingUp,
  Settings,
  LogOut,
  User,
  Shield,
  Database,
  Menu,
  X
} from 'lucide-react';

const POSAppContent: React.FC = () => {
  const { currentUser, isConnected, logout, settings } = usePOS();
  const [activeTab, setActiveTab] = useState<'cashier' | 'products' | 'admin' | 'settings'>('cashier');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // If not logged in, force LoginScreen
  if (!currentUser) {
    return <LoginScreen />;
  }

  // Helper to resolve translation for user roles
  const getRoleText = (role: string) => {
    if (role === 'super_admin') return 'مدير النظام (Super Admin)';
    if (role === 'cashier') return 'كاشير مبيعات';
    return role;
  };

  const navItems = [
    { id: 'cashier', title: 'شاشة الكاشير', icon: ShoppingCart, allowedRoles: ['super_admin', 'cashier'] },
    { id: 'products', title: 'إدارة الأصناف', icon: Boxes, allowedRoles: ['super_admin'] },
    { id: 'admin', title: 'لوحة الإدارة والتقارير', icon: TrendingUp, allowedRoles: ['super_admin'] },
    { id: 'settings', title: 'إعدادات النظام والنسخ', icon: Settings, allowedRoles: ['super_admin'] }
  ];

  const filteredNavItems = navItems.filter(item => item.allowedRoles.includes(currentUser.role));

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 font-sans flex flex-col selection:bg-indigo-500 selection:text-white" dir="rtl">
      
      {/* 1. TOP HEADER STATUS BAR */}
      <header className="bg-slate-900 text-white h-16 px-6 flex items-center justify-between shrink-0 relative z-40 shadow-lg">
        
        {/* Brand & Mobile Menu Button */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-md">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-base font-bold tracking-tight">
              {settings.store_name} <span className="text-indigo-400">| برايم</span>
            </h1>
          </div>
        </div>

        {/* Database Status & Active Cashier Badge */}
        <div className="flex items-center gap-4">
          
          {/* Supabase Indicator */}
          <div className="hidden sm:flex items-center gap-2 bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-xl text-xs">
            <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400 animate-pulse'}`} />
            <span className="text-slate-300 font-mono text-[10px]">
              {isConnected ? 'سحابة Supabase متصلة' : 'قاعدة بيانات الذاكرة المؤقتة'}
            </span>
          </div>

          {/* User profile dropdown info */}
          <div className="flex items-center gap-2.5 bg-slate-800 border border-slate-700 py-1 px-3 rounded-xl">
            <div className="w-7 h-7 bg-slate-700 rounded-lg flex items-center justify-center text-indigo-400 shrink-0">
              <User className="w-4 h-4" />
            </div>
            <div className="text-right hidden sm:block leading-tight">
              <p className="text-xs font-bold text-slate-200">{currentUser.name}</p>
              <p className="text-[9px] text-slate-400">{getRoleText(currentUser.role)}</p>
            </div>
          </div>

          {/* Logout Button */}
          <button
            onClick={() => {
              if (confirm('هل ترغب في تسجيل الخروج الآمن من النظام؟')) {
                logout();
              }
            }}
            className="p-2 bg-slate-800 hover:bg-rose-500/20 hover:text-rose-400 text-slate-300 rounded-xl transition-all border border-slate-700"
            title="تسجيل الخروج"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <div className="flex-1 flex relative overflow-hidden">
        
        {/* 2. SIDEBAR NAVIGATION (Desktop Right-aligned) */}
        <aside className="hidden md:flex flex-col w-64 bg-white border-l border-slate-200 p-4 shrink-0 shadow-sm justify-between z-30">
          <nav className="space-y-1.5">
            {filteredNavItems.map(item => {
              const IconComp = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id as any)}
                  className={`w-full flex items-center gap-3.5 py-3 px-4 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200/50'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <IconComp className="w-4 h-4 shrink-0" />
                  {item.title}
                </button>
              );
            })}
          </nav>

          {/* Footer inside sidebar */}
          <div className="border-t border-slate-100 pt-4 text-center">
            <p className="text-[10px] text-slate-400 font-mono">Prime POS v1.0.0</p>
            <p className="text-[9px] text-slate-500 mt-0.5">حقوق الطبع محفوظة © 2026</p>
          </div>
        </aside>

        {/* MOBILE SIDEBAR (Drawer overlay) */}
        {isMobileMenuOpen && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-30 md:hidden">
            <aside className="w-64 bg-white h-full border-l border-slate-200 p-5 flex flex-col justify-between shadow-2xl animate-fade-in" dir="rtl">
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <span className="text-xs font-bold text-slate-700">القائمة الفرعية</span>
                  <button onClick={() => setIsMobileMenuOpen(false)} className="text-slate-500 hover:text-slate-800">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <nav className="space-y-2">
                  {filteredNavItems.map(item => {
                    const IconComp = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveTab(item.id as any);
                          setIsMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 py-3 px-4 rounded-xl text-xs font-bold transition-all ${
                          isActive
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200/50'
                            : 'text-slate-500 hover:text-slate-850 hover:bg-slate-50'
                        }`}
                      >
                        <IconComp className="w-4 h-4 shrink-0" />
                        {item.title}
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="border-t border-slate-100 pt-4 text-center">
                <p className="text-[10px] text-slate-400 font-mono">Prime POS v1.0.0</p>
              </div>
            </aside>
          </div>
        )}

        {/* 3. MAIN WORKSPACE VIEWPORT */}
        <main className="flex-1 overflow-y-auto p-6 bg-slate-100 relative">
          {activeTab === 'cashier' && <CashierView />}
          {activeTab === 'products' && <ProductsView />}
          {activeTab === 'admin' && <AdminDashboard />}
          {activeTab === 'settings' && <SettingsView />}
        </main>

      </div>
    </div>
  );
};

export default function App() {
  return (
    <POSProvider>
      <POSAppContent />
    </POSProvider>
  );
}
