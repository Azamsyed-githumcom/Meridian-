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

export function NorthstarMark({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path d="M7 33V7l20 26V7" stroke="currentColor" strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M31.5 5.5l1.5 3.9 3.9 1.5-3.9 1.5-1.5 3.9-1.5-3.9L26 10.9l3.9-1.5 1.5-3.9Z" fill="currentColor" />
    </svg>
  );
}

export function GlobeIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3.5 12h17M12 3.5c2.5 2.4 3.8 5.3 3.8 8.5s-1.3 6.1-3.8 8.5C9.5 18.1 8.2 15.2 8.2 12S9.5 5.9 12 3.5Z" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

export function ChevronDown({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function GroundEngagingIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M5 8h13l3.5 11H8.5L5 8Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M9 19v4M13.5 19v4M18 19v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function HydraulicIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect x="4" y="12" width="16" height="9" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M20 16.5h5M9 12v9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="27" cy="16.5" r="2" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function UndercarriageIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect x="3.5" y="11" width="25" height="11" rx="5.5" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="10" cy="16.5" r="2.2" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="16" cy="16.5" r="2.2" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="22" cy="16.5" r="2.2" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function EngineIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M6 12h9v3h3.5l3.5 3.5V24H6V12Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M9 9v3M13 9v3M17 9v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="11" cy="18" r="1.6" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="17.5" cy="18" r="1.6" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

export function DumpTruckIcon({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path d="M4 11h10l3 7H4v-7Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M18 14h4l4 4v3h-8v-7Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="10" cy="24" r="2.3" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="22" cy="24" r="2.3" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12.3 24h7.4" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
