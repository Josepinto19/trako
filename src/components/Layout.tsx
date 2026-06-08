import { useState, type ReactNode } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Wrench, ClipboardList, Package, Bell, LogOut, Menu, X, Zap } from 'lucide-react';

interface Props {
  children: ReactNode;
  activeTab: string;
  onTabChange: (tab: string) => void;
  trialDaysLeft: number | null;
  emailEnabled: boolean;
}

const navItems = (emailEnabled: boolean) => {
  const items = [
    { id: 'work-orders', label: 'Work Orders', icon: ClipboardList },
    { id: 'parts', label: 'Parts', icon: Package },
  ];
  if (emailEnabled) {
    items.push({ id: 'notifications', label: 'Notifications', icon: Bell });
  }
  return items;
};

export default function Layout({ children, activeTab, onTabChange, trialDaysLeft, emailEnabled }: Props) {
  const { user, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const items = navItems(emailEnabled);

  return (
    <div className="min-h-screen bg-surface-950 flex">
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-surface-900 border-r border-surface-800 min-h-screen">
        <div className="p-6 border-b border-surface-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-brand-500/10 border border-brand-500/20 flex items-center justify-center">
              <Wrench className="w-5 h-5 text-brand-400" />
            </div>
            <span className="text-lg font-bold text-white tracking-tight">Tracko</span>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                activeTab === item.id
                  ? 'bg-brand-500/10 text-brand-400 border border-brand-500/20'
                  : 'text-surface-400 hover:text-surface-200 hover:bg-surface-800'
              }`}
            >
              <item.icon className="w-4.5 h-4.5" />
              {item.label}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-surface-800">
          <div className="text-xs text-surface-500 mb-3 truncate">{user?.email}</div>
          <button
            onClick={signOut}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-surface-400 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Top bar */}
        <header className="h-14 bg-surface-900/80 backdrop-blur-xl border-b border-surface-800 flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg text-surface-400 hover:text-white hover:bg-surface-800 transition-all"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <h2 className="text-sm font-semibold text-white">
              {items.find((i) => i.id === activeTab)?.label ?? 'Dashboard'}
            </h2>
          </div>

          {trialDaysLeft !== null && trialDaysLeft > 0 && (
            <div className="flex items-center gap-2 bg-brand-500/10 border border-brand-500/20 rounded-lg px-3 py-1.5">
              <Zap className="w-3.5 h-3.5 text-brand-400" />
              <span className="text-xs font-medium text-brand-300">
                Free Trial: {trialDaysLeft} day{trialDaysLeft !== 1 ? 's' : ''} left
              </span>
              <button className="text-xs font-semibold text-brand-400 hover:text-brand-300 ml-1 transition-colors">
                Upgrade
              </button>
            </div>
          )}
        </header>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-20 bg-surface-950/80 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)}>
            <div className="absolute top-14 left-0 w-64 bg-surface-900 border-r border-b border-surface-800 p-4 space-y-1 animate-fade-in" onClick={(e) => e.stopPropagation()}>
              {items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => { onTabChange(item.id); setMobileMenuOpen(false); }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    activeTab === item.id
                      ? 'bg-brand-500/10 text-brand-400'
                      : 'text-surface-400 hover:text-surface-200 hover:bg-surface-800'
                  }`}
                >
                  <item.icon className="w-4.5 h-4.5" />
                  {item.label}
                </button>
              ))}
              <div className="border-t border-surface-800 pt-3 mt-3">
                <button
                  onClick={signOut}
                  className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm text-surface-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Content */}
        <main className="flex-1 p-4 lg:p-6 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
