import { useId } from "react";

/** Official Instagram gradient glyph (DM-free): gradient rounded square + white camera. */
export default function InstagramIcon({ size = 16, className }: { size?: number; className?: string }) {
  const gid = useId().replace(/[:]/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true" role="img">
      <defs>
        <linearGradient id={`ig-${gid}`} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#FEDA75" />
          <stop offset="25%" stopColor="#FA7E1E" />
          <stop offset="50%" stopColor="#D62976" />
          <stop offset="75%" stopColor="#962FBF" />
          <stop offset="100%" stopColor="#4F5BD5" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="21" height="21" rx="5.5" fill={`url(#ig-${gid})`} />
      <rect x="6" y="6" width="12" height="12" rx="3.2" fill="none" stroke="#fff" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="3.1" fill="none" stroke="#fff" strokeWidth="1.8" />
      <circle cx="16.6" cy="7.4" r="1.15" fill="#fff" />
    </svg>
  );
}
