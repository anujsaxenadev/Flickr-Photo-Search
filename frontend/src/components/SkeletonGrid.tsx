/** Placeholder grid shown while results load. */
export function SkeletonGrid() {
  return (
    <ul className="photo-grid" aria-hidden="true">
      {Array.from({ length: 12 }, (_, index) => (
        <li key={index} className="photo-grid-item">
          <div className="skeleton-card" />
        </li>
      ))}
    </ul>
  );
}
