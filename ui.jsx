/* Petits composants d'interface réutilisables (style shadcn, sans dépendance). */
import { Inbox, AlertTriangle, Loader2 } from 'lucide-react';

export const cn = (...a) => a.filter(Boolean).join(' ');

export function Card({ className, hover, delay = 0, children, ...p }) {
  return (
    <div style={{ animationDelay: `${delay}ms` }} {...p}
      className={cn('rounded-card border border-line bg-card shadow-warm animate-rise',
        hover && 'transition duration-200 hover:-translate-y-0.5 hover:shadow-warmlg', className)}>
      {children}
    </div>
  );
}

const TONES = {
  neutral: 'bg-soft text-primary',
  ok: 'bg-sagesoft text-sage',
  warn: 'bg-[#F2E6D2] text-ochre dark:bg-[#3A2F1E]',
  crit: 'bg-[#F6DEDB] text-brick dark:bg-[#40201D]',
};
export const Badge = ({ tone = 'neutral', children, className }) => (
  <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium', TONES[tone], className)}>{children}</span>
);
export const DemoBadge = () => <Badge tone="warn">Démonstration</Badge>;

export function Button({ variant = 'primary', className, ...p }) {
  const v = {
    primary: 'bg-primary text-onprimary hover:opacity-90',
    ghost: 'border border-line bg-card text-ink hover:bg-soft',
    danger: 'bg-brick text-white hover:opacity-90',
  }[variant];
  return <button {...p} className={cn('inline-flex items-center justify-center gap-2 rounded-[10px] px-4 py-2 text-[13px] font-medium transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed', v, className)} />;
}

export function PageHeader({ label, title, desc, actions }) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[.22em] text-primary">{label}</p>
        <h1 className="rule text-[30px] leading-tight md:text-[34px]">{title}</h1>
        {desc && <p className="mt-3 text-[13px] leading-relaxed text-muted">{desc}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </header>
  );
}

export const Micro = ({ children, className }) => (
  <p className={cn('text-[10px] font-semibold uppercase tracking-[.16em] text-muted', className)}>{children}</p>
);

export function EmptyState({ icon: Icon = Inbox, title, text, action }) {
  return (
    <div className="flex flex-col items-center rounded-card border border-dashed border-line px-6 py-12 text-center">
      <Icon className="mb-3 h-7 w-7 text-primary" />
      <p className="font-serif text-lg">{title}</p>
      {text && <p className="mt-1 max-w-sm text-[13px] text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const ErrorBox = ({ children }) => (
  <div role="alert" className="flex items-start gap-2 rounded-[10px] border border-brick bg-[#F6DEDB] p-3 text-[13px] text-brick dark:bg-[#40201D]">
    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> <span>{children}</span>
  </div>
);

export const Skeleton = ({ className }) => <div className={cn('animate-pulse rounded-[10px] bg-line', className)} />;
export const Spinner = () => <Loader2 className="h-4 w-4 animate-spin" />;

/* Formulaires */
const inputCls = 'w-full rounded-[10px] border border-line bg-card px-3 py-2 text-[13px] text-ink placeholder:text-muted focus-visible:border-primary';
export function Field({ label, error, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12px] font-medium">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-[11px] text-muted">{hint}</span>}
      {error && <span className="mt-1 block text-[11px] text-brick">{error}</span>}
    </label>
  );
}
export const Input = (p) => <input {...p} className={cn(inputCls, p.className)} />;
export const Textarea = (p) => <textarea rows={3} {...p} className={cn(inputCls, p.className)} />;
export const Select = ({ children, ...p }) => <select {...p} className={cn(inputCls, p.className)}>{children}</select>;

/* Pastilles de filtre (onglets) */
export function Pills({ value, onChange, items }) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist">
      {items.map(([k, label]) => (
        <button key={k} role="tab" aria-selected={value === k} onClick={() => onChange(k)}
          className={cn('rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition duration-200',
            value === k ? 'border-primary bg-primary text-onprimary' : 'border-line bg-card hover:bg-soft')}>
          {label}
        </button>
      ))}
    </div>
  );
}
