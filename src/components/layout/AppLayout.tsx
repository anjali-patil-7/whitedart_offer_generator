import React, { useState } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  Building2,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  FilePlus2,
  FileText,
  HardDrive,
  LayoutDashboard,
  Mail,
  Menu,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { cn } from '@/src/utils/cn';
import { Button } from '@/src/components/ui/Button';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'Candidates', to: '/candidates', icon: Users },
  { label: 'Generate Offer', to: '/generate-offer', icon: FilePlus2 },
  { label: 'Offer Letters', to: '/offer-letters', icon: FileCheck2 },
  { label: 'Letter Templates', to: '/letter-templates', icon: FileText },
  { label: 'Email Templates', to: '/email-templates', icon: Mail },
  { label: 'Incentive Policies', to: '/incentive-policies', icon: Award },
  { label: 'Company Settings', to: '/settings', icon: Building2 },
];

const ROUTE_META: Record<string, { title: string; breadcrumb: string }> = {
  '/': { title: 'Dashboard', breadcrumb: 'Overview' },
  '/candidates': { title: 'Candidates', breadcrumb: 'Candidates' },
  '/generate-offer': { title: 'Generate Offer Letter', breadcrumb: 'Generate Offer' },
  '/offer-letters': { title: 'Offer Letters', breadcrumb: 'Offer Letters' },
  '/letter-templates': { title: 'Letter Templates', breadcrumb: 'Letter Templates' },
  '/email-templates': { title: 'Email Templates', breadcrumb: 'Email Templates' },
  '/incentive-policies': { title: 'Incentive Policies', breadcrumb: 'Incentive Policies' },
  '/settings': { title: 'Company Settings', breadcrumb: 'Company Settings' },
};

export function OfferDeskMark({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M7 4h7l5 5v11a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M14 4v5h5M9.5 14.5l2 2 3.5-4"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <div className="font-display text-base font-bold tracking-tight text-slate-900 leading-none truncate">
            OfferDesk
          </div>
          <div className="mt-1 text-[11px] text-slate-500 leading-none truncate">
            Professional offers, made simple
          </div>
        </div>
      )}
    </div>
  );
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const meta = ROUTE_META[location.pathname] || {
    title: 'OfferDesk',
    breadcrumb: 'Workspace',
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col shrink-0 border-r border-slate-200 bg-white transition-all duration-200 no-print sticky top-0 h-screen',
          sidebarCollapsed ? 'w-[72px]' : 'w-[252px]',
        )}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200">
          <Link to="/" className="min-w-0 focus-visible:outline-none">
            <OfferDeskMark collapsed={sidebarCollapsed} />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer shrink-0"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                title={sidebarCollapsed ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap',
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                    sidebarCollapsed && 'justify-center px-2',
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Browser-local storage notice */}
        <div className="p-3 border-t border-slate-200">
          {sidebarCollapsed ? (
            <div
              title="Data is saved locally in this browser only and does not sync across devices."
              className="flex items-center justify-center p-2 rounded-lg bg-slate-50 text-slate-500"
            >
              <HardDrive className="h-4 w-4" />
            </div>
          ) : (
            <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <HardDrive className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                <span>Browser-Local Storage</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                Records are stored locally in this browser and are not synced across devices.
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/45"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-68 max-w-[85vw] bg-white h-full flex flex-col border-r border-slate-200 shadow-xl">
            <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200">
              <OfferDeskMark />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-200">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-500">
                Data is stored locally in your current browser and is not synced across devices.
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 whitespace-nowrap">
                <Link to="/" className="hover:text-slate-800 transition-colors">
                  OfferDesk
                </Link>
                <span aria-hidden="true">/</span>
                <span className="text-slate-700 font-medium truncate">{meta.breadcrumb}</span>
              </div>
              <h1 className="font-display text-base sm:text-lg font-semibold text-slate-900 truncate leading-tight">
                {meta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              to="/settings"
              title="Company Settings"
              aria-label="Company Settings"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
            >
              <Settings className="h-4 w-4" />
            </Link>
            <Button
              size="md"
              onClick={() => navigate('/generate-offer')}
              className="whitespace-nowrap shrink-0"
            >
              <FilePlus2 className="h-4 w-4" />
              <span className="hidden sm:inline">Quick Generate Offer</span>
              <span className="sm:hidden">New Offer</span>
            </Button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
