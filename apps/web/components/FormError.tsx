import clsx from 'clsx';

interface FormErrorProps {
  message?: string;
  className?: string;
}

export default function FormError({ message, className }: FormErrorProps) {
  if (!message) return null;

  return (
    <div
      className={clsx(
        'rounded bg-red-500/10 border border-danger p-3 text-sm text-danger',
        className
      )}
    >
      {message}
    </div>
  );
}
