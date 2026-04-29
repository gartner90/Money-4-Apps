'use client';

import Button from './Button';

interface AlertModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  type?: 'success' | 'error' | 'info';
  onClose: () => void;
}

export default function AlertModal({
  isOpen,
  title,
  message,
  type = 'info',
  onClose,
}: AlertModalProps) {
  if (!isOpen) return null;

  const getBgColor = () => {
    switch (type) {
      case 'success':
        return 'bg-green-900 bg-opacity-20 border-green-700';
      case 'error':
        return 'bg-red-900 bg-opacity-20 border-red-700';
      default:
        return 'bg-blue-900 bg-opacity-20 border-blue-700';
    }
  };

  const getTitleColor = () => {
    switch (type) {
      case 'success':
        return 'text-green-300';
      case 'error':
        return 'text-red-300';
      default:
        return 'text-blue-300';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className={`rounded-lg p-6 border max-w-sm w-full mx-4 ${getBgColor()}`}>
        <h2 className={`text-lg font-bold mb-2 ${getTitleColor()}`}>{title}</h2>
        <p className={`mb-6 ${getTitleColor()}`}>{message}</p>
        <div className="flex justify-end">
          <Button
            variant="primary"
            onClick={onClose}
          >
            OK
          </Button>
        </div>
      </div>
    </div>
  );
}
