import { CheckCircle2, Info, ShieldAlert, XCircle } from 'lucide-react';
import type { ReactNode } from 'react';

type NoticeVariant = 'info' | 'warning' | 'error' | 'success';

interface NoticeBannerProps {
  variant?: NoticeVariant;
  title?: string;
  children: ReactNode;
  className?: string;
}

const variantStyles: Record<NoticeVariant, { wrapper: string; icon: typeof Info }> = {
  info: {
    wrapper: 'border-accent/25 bg-accent/10 text-slate-200',
    icon: Info,
  },
  warning: {
    wrapper: 'border-amber-400/25 bg-amber-400/10 text-amber-100',
    icon: ShieldAlert,
  },
  error: {
    wrapper: 'border-rose-400/30 bg-rose-500/10 text-rose-100',
    icon: XCircle,
  },
  success: {
    wrapper: 'border-emerald-400/25 bg-emerald-500/10 text-emerald-100',
    icon: CheckCircle2,
  },
};

export function NoticeBanner({
  variant = 'info',
  title,
  children,
  className = '',
}: NoticeBannerProps) {
  const { wrapper, icon: Icon } = variantStyles[variant];
  const role = variant === 'error' ? 'alert' : 'status';

  return (
    <div
      role={role}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed ${wrapper} ${className}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0 opacity-90" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        {title ? <p className="mb-0.5 font-semibold text-white">{title}</p> : null}
        <div>{children}</div>
      </div>
    </div>
  );
}
