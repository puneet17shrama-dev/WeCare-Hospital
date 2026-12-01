import { useEffect } from 'react';
import { User } from 'firebase/auth';
import { X } from 'lucide-react';
import { AuthPanel } from './AuthPanel';

interface AuthModalProps {
  isOpen: boolean;
  currentUser: User | null;
  onClose: () => void;
  onAuthenticated: (user: User) => void;
}

export function AuthModal({
  isOpen,
  currentUser,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md max-h-[92vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 id="auth-modal-title" className="font-display text-lg font-bold text-slate-900">
              Patient Portal Sign In
            </h2>
            <p className="text-xs text-slate-500">
              Sign in or create an account before booking
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            aria-label="Close sign in dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <AuthPanel
            currentUser={currentUser}
            contextSubtitle="Your WeCare Hospital account securely saves your contact profile and appointment history."
            onSuccess={onAuthenticated}
            onCancel={onClose}
          />
        </div>
      </div>
    </div>
  );
}
