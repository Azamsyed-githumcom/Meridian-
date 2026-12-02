type IconProps = { className?: string };

export function ArrowRight({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 12h15M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function ArrowLeft({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M20 12H5M11 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function ArrowUpRight({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 18 18 6M8 6h10v10" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function SearchIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="m15.5 15.5 4 4" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function UserIcon({ className }: IconProps) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="8" r="3.25" stroke="currentColor" strokeWidth="1.5" /><path d="M5.5 20c.65-3.35 2.8-5 6.5-5s5.85 1.65 6.5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>;
}

export function CartIcon({ className }: IconProps) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 4h2l1.5 10.25h10.9L20 7H6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /><circle cx="8.5" cy="19" r="1" fill="currentColor" /><circle cx="17" cy="19" r="1" fill="currentColor" /></svg>;
}

export function CommandSearchIcon({ className }: IconProps) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.8" cy="10.8" r="5.85" stroke="currentColor" strokeWidth="1.8" /><path d="m15.3 15.3 4.2 4.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>;
}

export function ProfileIcon({ className }: IconProps) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="8.25" r="3.1" stroke="currentColor" strokeWidth="1.65" /><path d="M5.35 19.25c.8-3.05 3.02-4.7 6.65-4.7s5.85 1.65 6.65 4.7" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" /></svg>;
}

export function BagIcon({ className }: IconProps) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5.75 8.5h12.5l-.7 10a1.6 1.6 0 0 1-1.6 1.5h-7.9a1.6 1.6 0 0 1-1.6-1.5l-.7-10Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M8.8 9V7.15a3.2 3.2 0 0 1 6.4 0V9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>;
}

export function MenuIcon({ className }: IconProps) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 7.5h16M4 12h16M4 16.5h16" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" /></svg>;
}

export function CloseIcon({ className }: IconProps) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6.5 6.5 11 11m0-11-11 11" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" /></svg>;
}

export function Plus({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function Mark({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <circle cx="20" cy="20" r="18.5" stroke="currentColor" />
      <path d="M6 26.5 20 8l14 18.5M12.5 26.5H27.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M20 8v18.5" stroke="currentColor" strokeWidth="1" opacity=".45" />
    </svg>
  );
}
