// Original, replaceable app mark (abstract ball + pulse line). Not an official club crest.
export function AppMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="15" className="fill-sidebar" />
      <circle cx="16" cy="16" r="11" fill="none" className="stroke-primary" strokeWidth="2" />
      <path d="M6 17h6l2-5 4 9 2-4h6" fill="none" className="stroke-primary" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
