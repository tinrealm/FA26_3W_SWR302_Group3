import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, KeyRound, PackageCheck, Shield, UserCheck, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../api/client';

const DEMO_ACCOUNTS = [
  {
    role: 'Thành viên (Member 1)',
    email: 'member1@club.edu.vn',
    note: 'Đang giữ Phiếu #1 (CAM-02, AUD-02)',
    icon: UserCheck,
    color: 'border-blue-200 bg-blue-50/70 hover:bg-blue-100/70 text-blue-900',
  },
  {
    role: 'Thành viên (Member 2)',
    email: 'member2@club.edu.vn',
    note: 'Có Phiếu #2 Chờ duyệt & Phiếu #3 Quá hạn',
    icon: UserCheck,
    color: 'border-sky-200 bg-sky-50/70 hover:bg-sky-100/70 text-sky-900',
  },
  {
    role: 'Thủ kho (Manager)',
    email: 'manager@club.edu.vn',
    note: 'Duyệt phiếu, Check-out/in, Bảo trì (Phần 2)',
    icon: Wrench,
    color: 'border-amber-200 bg-amber-50/70 hover:bg-amber-100/70 text-amber-900',
  },
  {
    role: 'Chủ nhiệm (Admin)',
    email: 'admin@club.edu.vn',
    note: 'Thống kê, Danh mục, Người dùng (Phần 3)',
    icon: Shield,
    color: 'border-purple-200 bg-purple-50/70 hover:bg-purple-100/70 text-purple-900',
  },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('member1@club.edu.vn');
  const [password, setPassword] = useState('123456');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performLogin = async (loginEmail: string, loginPass: string) => {
    setError(null);
    setSubmitting(true);
    try {
      const loggedUser = await login(loginEmail, loginPass);
      if (loggedUser.role === 'ADMIN') {
        navigate('/admin/dashboard');
      } else if (loggedUser.role === 'MANAGER') {
        navigate('/manager/requests');
      } else {
        navigate('/catalog');
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Không thể kết nối đến máy chủ.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLogin(email, password);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 bg-white rounded-2xl shadow-2xl overflow-hidden">
        {/* Left: Login Form */}
        <div className="p-8 sm:p-10 flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-6">
            <div className="h-11 w-11 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md">
              <PackageCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Thiết bị CLB</h1>
              <p className="text-xs text-slate-500">Club Equipment Management System</p>
            </div>
          </div>

          <h2 className="text-lg font-semibold text-slate-800 mb-1">Đăng nhập hệ thống</h2>
          <p className="text-sm text-slate-500 mb-6">
            Đăng nhập để tra cứu thiết bị, tạo phiếu mượn hoặc quản lý kho CLB.
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                Email CLB
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="member1@club.edu.vn"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
                Mật khẩu
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold text-sm transition-colors shadow-sm"
            >
              {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>
        </div>

        {/* Right: Quick Demo Accounts */}
        <div className="bg-slate-50 border-t md:border-t-0 md:border-l border-slate-200 p-8 sm:p-10 flex flex-col justify-center">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            <KeyRound className="h-4 w-4 text-blue-600" />
            <span>Tài khoản Demo nhanh (Mật khẩu: 123456)</span>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Nhấn vào một vai trò bên dưới để đăng nhập nhanh phục vụ kiểm thử và trình bày 4 Main Flows.
          </p>

          <div className="space-y-2.5">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = acc.icon;
              return (
                <button
                  key={acc.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword('123456');
                    void performLogin(acc.email, '123456');
                  }}
                  className={`w-full text-left p-3 rounded-xl border transition-colors flex items-start gap-3 ${acc.color}`}
                >
                  <Icon className="h-5 w-5 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">{acc.role}</div>
                    <div className="text-xs opacity-80 font-mono truncate">{acc.email}</div>
                    <div className="text-[11px] opacity-75 mt-0.5">{acc.note}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
