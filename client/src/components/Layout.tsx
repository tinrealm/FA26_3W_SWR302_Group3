import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Boxes,
  ClipboardCheck,
  ClipboardList,
  FolderKanban,
  LogOut,
  Menu,
  PackageSearch,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { RoleBadge } from './StatusBadge';
import { UserRole } from '../types';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
  section: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    to: '/catalog',
    label: 'Danh mục thiết bị',
    icon: PackageSearch,
    roles: ['MEMBER', 'MANAGER', 'ADMIN'],
    section: 'Thành viên',
  },
  {
    to: '/my-requests',
    label: 'Phiếu mượn của tôi',
    icon: ClipboardList,
    roles: ['MEMBER', 'MANAGER', 'ADMIN'],
    section: 'Thành viên',
  },
  {
    to: '/manager/requests',
    label: 'Duyệt & Giao nhận',
    icon: ClipboardCheck,
    roles: ['MANAGER', 'ADMIN'],
    section: 'Thủ kho (Phần 2)',
  },
  {
    to: '/manager/inventory',
    label: 'Quản lý kho thiết bị',
    icon: Boxes,
    roles: ['MANAGER', 'ADMIN'],
    section: 'Thủ kho (Phần 2)',
  },
  {
    to: '/manager/maintenance',
    label: 'Bảo trì & Hư hỏng',
    icon: Wrench,
    roles: ['MANAGER', 'ADMIN'],
    section: 'Thủ kho (Phần 2)',
  },
  {
    to: '/admin/dashboard',
    label: 'Thống kê tổng quan',
    icon: BarChart3,
    roles: ['ADMIN'],
    section: 'Chủ nhiệm (Phần 3)',
  },
  {
    to: '/admin/categories',
    label: 'Danh mục loại thiết bị',
    icon: FolderKanban,
    roles: ['ADMIN'],
    section: 'Chủ nhiệm (Phần 3)',
  },
  {
    to: '/admin/users',
    label: 'Thành viên & Phân quyền',
    icon: Users,
    roles: ['ADMIN'],
    section: 'Chủ nhiệm (Phần 3)',
  },
];

export function Layout({ title, children }: { title: string; children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const sections = Array.from(new Set(visibleItems.map((i) => i.section)));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-100 w-64">
      <div className="px-5 py-5 border-b border-slate-800 flex items-center justify-between">
        <div>
          <div className="text-sm font-bold tracking-wide text-white">CLUB EQUIPMENT</div>
          <div className="text-xs text-slate-400">Quản lý tài sản CLB</div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden text-slate-400 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {sections.map((section) => (
          <div key={section}>
            <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {section}
            </div>
            <div className="space-y-1">
              {visibleItems
                .filter((i) => i.section === section)
                .map((item) => {
                  const Icon = item.icon;
                  const active = location.pathname === item.to;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        active
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-800 bg-slate-950/40 space-y-3">
        <div className="space-y-1">
          <div className="text-sm font-semibold text-white truncate">{user.full_name}</div>
          <div className="text-xs text-slate-400 truncate">
            {user.student_code} • {user.email}
          </div>
          <div className="pt-1">
            <RoleBadge role={user.role} />
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Đăng xuất
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block shrink-0">{sidebarContent}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10">{sidebarContent}</div>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 truncate">{title}</h1>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500">
            <span>Xin chào,</span>
            <span className="font-semibold text-slate-800">{user.full_name}</span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
