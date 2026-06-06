/** @fileoverview Skeleton loader component */
export default function Skeleton({ width = '100%', height = 20, borderRadius = 8, className = '' }) {
  return (
    <div
      className={`skeleton ${className}`}
      style={{ width, height, borderRadius }}
      aria-busy="true"
      aria-label="Loading…"
    />
  );
}

export function SkeletonCard({ rows = 3 }) {
  return (
    <div className="glass-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <Skeleton height={24} width="60%" />
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} height={16} width={`${90 - i * 15}%`} />
      ))}
    </div>
  );
}
