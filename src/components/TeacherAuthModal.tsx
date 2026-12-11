import { useEffect, useRef, useState } from 'react';
import { Lock, X, AlertCircle, Eye, EyeOff } from 'lucide-react';

interface TeacherAuthModalProps {
  open: boolean;
  expectedPassword: string;
  onSuccess: () => void;
  onClose: () => void;
}

export function TeacherAuthModal({
  open,
  expectedPassword,
  onSuccess,
  onClose,
}: TeacherAuthModalProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setPassword('');
    setError('');
    setShowPassword(false);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const entered = password.trim();
    if (!entered) {
      setError('Vui lòng nhập mật khẩu giảng viên.');
      inputRef.current?.focus();
      return;
    }
    if (entered !== expectedPassword) {
      setError('Mật khẩu không chính xác. Khu vực này chỉ dành cho Giảng viên.');
      setPassword('');
      inputRef.current?.focus();
      return;
    }
    setError('');
    setPassword('');
    onSuccess();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2544]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-auth-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0F2544] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4 text-[#E2B13C]" />
            </div>
            <div>
              <h2 id="teacher-auth-title" className="text-sm font-bold">
                Xác thực quyền Giảng viên
              </h2>
              <p className="text-[11px] text-slate-300">
                Khu vực quản lý bộ đề, đáp án và bảng điểm
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ xác thực"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-slate-600 leading-relaxed">
            Nhập mật khẩu giảng viên để truy cập Khu vực Quản lý Giảng viên. Sinh viên vui lòng quay lại màn hình chính để thực hiện bài làm.
          </p>

          <div>
            <label
              htmlFor="teacher-password-input"
              className="block text-xs font-semibold text-[#0F2544] mb-1.5"
            >
              Mật khẩu Giảng viên
            </label>
            <div className="relative">
              <input
                ref={inputRef}
                id="teacher-password-input"
                type={showPassword ? 'text' : 'password'}
                autoComplete="off"
                placeholder="Nhập mật khẩu..."
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError('');
                }}
                className={`w-full rounded-lg border px-3.5 py-2.5 pr-10 text-sm text-[#0F2544] focus:outline-none focus:ring-2 ${
                  error
                    ? 'border-rose-400 bg-rose-50/40 focus:ring-rose-500'
                    : 'border-slate-300 focus:ring-[#1D63B8]'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="absolute inset-y-0 right-2.5 flex items-center text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F2544] hover:bg-[#16335B] text-white text-xs font-bold transition-colors"
            >
              <Lock className="w-3.5 h-3.5 text-[#E2B13C]" />
              Mở khóa &amp; Truy cập
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
