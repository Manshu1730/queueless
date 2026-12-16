export function Brand({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return <span className="inline-flex items-center gap-2.5">
    <span className={`relative flex h-9 w-9 items-center justify-center rounded-[12px] ${light ? 'bg-white/10' : 'bg-brand-500'} shadow-[0_5px_12px_rgba(49,94,247,.22)]`}>
      <svg viewBox="0 0 36 36" className="h-[25px] w-[25px]" fill="none" aria-hidden="true">
        <path d="M9 12.2a5.2 5.2 0 0 1 5.2-5.2h7.1a5.2 5.2 0 0 1 0 10.4h-5.1" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M27 23.8a5.2 5.2 0 0 1-5.2 5.2h-7.1a5.2 5.2 0 0 1 0-10.4h5.1" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
        <path d="m21.5 18 3.1 3.1 4.7-5" stroke="#8FF1C9" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
    {!compact && <span className={`font-display text-[18px] font-extrabold tracking-[-.055em] ${light ? 'text-white' : 'text-[#17264c]'}`}>Queue<span className={light ? 'text-blue-200' : 'text-brand-500'}>Less</span></span>}
  </span>;
}
