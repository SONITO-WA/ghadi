/** Squelettes affichés instantanément pendant le chargement serveur (perception de vitesse). */
export function ListSkeleton({ rows = 4, title = true }: { rows?: number; title?: boolean }) {
  return (
    <div className="grid gap-4" aria-busy="true" aria-live="polite">
      {title && <div className="skeleton h-10 w-64" />}
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton h-32 w-full" style={{ animationDelay: `${i * 90}ms` }} />
      ))}
    </div>
  );
}
