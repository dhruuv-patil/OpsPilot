import { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import {
  LayoutGrid,
  Server,
  Rocket,
  AlertTriangle,
  FileText,
  BookOpen,
  History,
  Settings,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Menu,
  X,
  Search,
  Bell,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { BrandMark } from '../components/common/BrandMark';
import { StatusBadge } from '../components/common/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useEnvironment } from '../context/EnvironmentContext';
import api from '../services/api';
import { formatRelativeTime, getInitials } from '../utils/format';

const NAV_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutGrid },
      { to: '/services', label: 'Services', icon: Server },
      { to: '/deployments', label: 'Deployments', icon: Rocket },
    ],
  },
  {
    label: 'Reliability',
    items: [
      { to: '/incidents', label: 'Incidents', icon: AlertTriangle },
      { to: '/events', label: 'Logs', icon: FileText },
    ],
  },
  {
    label: 'Knowledge',
    items: [{ to: '/runbooks', label: 'Runbooks', icon: BookOpen }],
  },
  {
    label: 'Organization',
    items: [
      { to: '/audit-logs', label: 'Audit trail', icon: History, roles: ['Admin', 'Engineer'] },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export function AppLayout() {
  const { user, logout } = useAuth();
  const { environment, setEnvironment } = useEnvironment();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [envOpen, setEnvOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const envRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // ⌘K / Ctrl+K focuses quick search
  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    function handleOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
      if (envRef.current && !envRef.current.contains(e.target)) setEnvOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    let active = true;
    async function loadNotifications() {
      try {
        const [openRes, invRes] = await Promise.all([
          api.get('/incidents', { params: { status: 'Open', limit: 4 } }),
          api.get('/incidents', { params: { status: 'Investigating', limit: 3 } }),
        ]);
        if (!active) return;
        const merged = [...(openRes.data.data || []), ...(invRes.data.data || [])].slice(0, 6);
        setNotifications(merged);
      } catch {
        // Non-blocking notification check
      }
    }
    loadNotifications();
    return () => {
      active = false;
    };
  }, [location.pathname]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) return;
    navigate(`/events?search=${encodeURIComponent(q)}`);
    setSearchTerm('');
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Signed out');
      navigate('/login');
    } catch {
      toast.error('Failed to sign out');
    }
  };

  const envLabel = environment === 'All' ? 'opspilot · all' : `opspilot · ${environment.toLowerCase()}`;

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div className="flex h-14 items-center justify-between px-4">
        <Link to="/dashboard" className="flex items-center gap-2.5 overflow-hidden">
          <BrandMark size={26} />
          {(!collapsed || isMobile) && (
            <span className="text-[14px] font-semibold tracking-tight text-white">OpsPilot</span>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-md border border-white/10 p-1 text-neutral-400 hover:bg-white/[0.06] hover:text-white"
            aria-label="Close navigation"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden h-6 w-6 items-center justify-center rounded-md border border-white/10 bg-[#111111] text-neutral-400 transition-colors hover:border-white/20 hover:text-white lg:inline-flex"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" />
            )}
          </button>
        )}
      </div>

      {/* Environment switcher pill inside sidebar */}
      {(!collapsed || isMobile) && (
        <div className="relative px-3 pt-1 pb-3" ref={envRef}>
          <button
            type="button"
            onClick={() => setEnvOpen((o) => !o)}
            aria-label="Switch environment scope"
            className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/[0.09] bg-[#111111] px-2.5 py-2 text-left transition-colors hover:border-white/[0.16]"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-white/10 bg-white/[0.05] text-[10px] font-semibold text-neutral-200">
                O
              </span>
              <span className="truncate text-xs font-medium text-neutral-200">{envLabel}</span>
            </span>
            <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-neutral-500" />
          </button>

          {envOpen && (
            <div className="animate-modal-in absolute left-3 right-3 top-[52px] z-40 overflow-hidden rounded-lg border border-white/[0.14] bg-[#111111] p-1 shadow-modal">
              {['All', 'Production', 'Staging', 'Development'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setEnvironment(opt);
                    setEnvOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                    environment === opt
                      ? 'bg-white text-neutral-950 font-medium'
                      : 'text-neutral-300 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <span>{opt === 'All' ? 'All environments' : opt}</span>
                  {environment === opt && <span className="text-[10px]">Active</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Grouped navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-2" aria-label="Primary navigation">
        {NAV_GROUPS.map((group) => {
          const items = group.items.filter(
            (item) => !item.roles || item.roles.includes(user?.role)
          );
          if (!items.length) return null;
          return (
            <div key={group.label}>
              {(!collapsed || isMobile) && (
                <p className="mb-1.5 px-2.5 text-[10px] font-medium uppercase tracking-[0.12em] text-neutral-500">
                  {group.label}
                </p>
              )}
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      title={collapsed && !isMobile ? item.label : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
                          isActive
                            ? 'bg-white/[0.07] text-white border border-white/[0.07]'
                            : 'text-neutral-400 hover:bg-white/[0.04] hover:text-neutral-100 border border-transparent'
                        } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              isActive ? 'text-white' : 'text-neutral-500'
                            }`}
                          />
                          {(!collapsed || isMobile) && (
                            <span className="truncate">{item.label}</span>
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Bottom user card */}
      <div className="border-t border-white/[0.07] p-3" ref={profileRef}>
        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((o) => !o)}
            className={`flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-white/[0.05] ${
              collapsed && !isMobile ? 'justify-center' : ''
            }`}
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#181818] text-[11px] font-semibold text-neutral-200">
              {getInitials(user?.name)}
            </div>
            {(!collapsed || isMobile) && (
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-xs font-medium text-neutral-100">{user?.name}</p>
                <p className="truncate text-[10px] uppercase tracking-wider text-neutral-500">
                  {user?.role}
                </p>
              </div>
            )}
          </button>

          {profileOpen && (
            <div className="animate-modal-in absolute bottom-12 left-0 z-40 w-56 overflow-hidden rounded-xl border border-white/[0.14] bg-[#111111] shadow-modal">
              <div className="border-b border-white/[0.08] px-3.5 py-2.5">
                <p className="truncate text-xs font-medium text-white">{user?.name}</p>
                <p className="truncate text-[11px] text-neutral-400">{user?.email}</p>
              </div>
              <div className="p-1">
                <Link
                  to="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-neutral-300 hover:bg-white/[0.06] hover:text-white"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Profile & security
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs text-red-400 hover:bg-red-500/10"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-canvas text-ink-primary">
      {/* Desktop sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden border-r border-white/[0.07] bg-sidebar transition-[width] duration-200 lg:block ${
          collapsed ? 'w-[64px]' : 'w-[228px]'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-[250px] border-r border-white/[0.12] bg-sidebar">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div
        className={`flex min-w-0 flex-1 flex-col transition-[padding] duration-200 ${
          collapsed ? 'lg:pl-[64px]' : 'lg:pl-[228px]'
        }`}
      >
        {/* Minimal top bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-white/[0.07] bg-canvas/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex rounded-lg border border-white/10 p-1.5 text-neutral-400 hover:bg-white/[0.05] hover:text-white lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>

            <form onSubmit={handleSearchSubmit} className="relative w-full max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search..."
                aria-label="Search event logs"
                className="w-full rounded-lg border border-white/[0.08] bg-[#0A0A0A] py-1.5 pl-9 pr-12 text-xs text-neutral-100 placeholder:text-neutral-500 transition-colors focus:border-white/25 focus:outline-none"
              />
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-sans text-[10px] text-neutral-500 sm:inline">
                ⌘K
              </kbd>
            </form>
          </div>

          <div className="flex items-center gap-2">
            {/* Hidden-on-desktop quick environment selector stays accessible on narrow viewports */}
            <select
              value={environment}
              onChange={(e) => setEnvironment(e.target.value)}
              aria-label="Filter by environment"
              className="rounded-lg border border-white/[0.08] bg-[#0A0A0A] px-2.5 py-1.5 text-xs text-neutral-300 focus:border-white/25 focus:outline-none lg:hidden"
            >
              <option value="All">All</option>
              <option value="Production">Production</option>
              <option value="Staging">Staging</option>
              <option value="Development">Development</option>
            </select>

            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative rounded-lg p-2 text-neutral-400 transition-colors hover:bg-white/[0.05] hover:text-white"
                aria-label="Active incident notifications"
              >
                <Bell className="h-4 w-4" />
                {notifications.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-red-500" />
                )}
              </button>

              {notifOpen && (
                <div className="animate-modal-in absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-white/[0.14] bg-[#0A0A0A] shadow-modal">
                  <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
                    <span className="text-xs font-medium text-white">Active incidents</span>
                    <span className="text-[11px] text-neutral-500 tabular-nums">
                      {notifications.length} active
                    </span>
                  </div>
                  <div className="max-h-72 divide-y divide-white/[0.06] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-neutral-500">
                        No open or investigating incidents.
                      </div>
                    ) : (
                      notifications.map((inc) => (
                        <Link
                          key={inc._id}
                          to={`/incidents/${inc._id}`}
                          onClick={() => setNotifOpen(false)}
                          className="block px-4 py-3 transition-colors hover:bg-white/[0.03]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <StatusBadge value={inc.severity} />
                            <span className="text-[11px] text-neutral-500">
                              {formatRelativeTime(inc.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1.5 line-clamp-1 text-xs font-medium text-neutral-100">
                            {inc.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-neutral-500">
                            {inc.serviceId?.name || 'Service'} · {inc.status}
                          </p>
                        </Link>
                      ))
                    )}
                  </div>
                  <Link
                    to="/incidents"
                    onClick={() => setNotifOpen(false)}
                    className="block border-t border-white/[0.08] bg-white/[0.02] px-4 py-2 text-center text-xs font-medium text-neutral-200 hover:bg-white/[0.05]"
                  >
                    View all incidents
                  </Link>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page outlet */}
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-7 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
