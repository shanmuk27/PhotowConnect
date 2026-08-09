import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("size-9", className)}
      aria-hidden
    >
      <defs>
        <linearGradient id="brand-mark-gradient" x1="0" y1="0" x2="40" y2="40">
          <stop offset="0%" stopColor="#0f2a5c" />
          <stop offset="55%" stopColor="#1f46d8" />
          <stop offset="100%" stopColor="#ff6b35" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="38" height="38" rx="11" fill="url(#brand-mark-gradient)" />
      <circle cx="20" cy="20" r="10.5" fill="white" fillOpacity="0.18" />
      <path
        d="M20 12.5a4.5 4.5 0 0 1 4.5 4.5c0 1.7-.9 3.1-2.2 3.9a4.4 4.4 0 0 1 2.2 3.6c0 2.5-2 4.5-4.5 4.5s-4.5-2-4.5-4.5c0-1.4.7-2.7 1.7-3.6l.5-.5.5.5c1 .9 1.7 2.2 1.7 3.6 0 1.4-1.1 2.5-2.5 2.5s-2.5-1.1-2.5-2.5c0-.9.5-1.8 1.3-2.2l.3-.2.2.3c.3.4.6.7.7 1a.75.75 0 0 1-1.35.66l-.03-.05-.04-.04c-.13-.13-.3-.23-.55-.4l-.4.4A4.46 4.46 0 0 0 15.5 17a4.5 4.5 0 0 1 4.5-4.5Z"
        fill="white"
      />
    </svg>
  );
}
