'use client';

import { useEffect } from 'react';
import { CheckCircle, AlertCircle, X } from 'lucide-react';

interface ToastProps {
  message: string;
  type: 'success' | 'error';
  onClose: () => void;
}

export default function Toast({ message, type, onClose }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const bgColor = type === 'success' ? 'bg-emerald-900' : 'bg-red-900';
  const borderColor = type === 'success' ? 'border-emerald-700' : 'border-red-700';
  const textColor = type === 'success' ? 'text-emerald-300' : 'text-red-300';
  const Icon = type === 'success' ? CheckCircle : AlertCircle;

  return (
    <div className={`fixed top-4 right-4 ${bgColor} ${borderColor} border rounded-lg p-4 flex items-center gap-3 shadow-lg animate-in fade-in slide-in-from-right-4 duration-200`}>
      <Icon size={20} className={textColor} />
      <span className={`${textColor} text-sm font-medium`}>{message}</span>
      <button
        onClick={onClose}
        className={`${textColor} hover:opacity-70 ml-2`}
      >
        <X size={16} />
      </button>
    </div>
  );
}
