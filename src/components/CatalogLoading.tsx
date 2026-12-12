import styles from "./catalog-loading.module.css";

export function CatalogLoading({ label, motionEnabled = true, compact = false }: { label: string; motionEnabled?: boolean; compact?: boolean }) {
  return (
    <div className={styles["loading"]} data-animate={motionEnabled} data-compact={compact} role="status">
      <span className={styles["loadingFootsteps"]} aria-hidden="true">
        {[0, 1, 2].map(step => (
          <svg key={step} viewBox="0 0 20 36" fill="currentColor" focusable="false">
            <path d="M10 1C4 1 1 6 1 13c0 6 3 9 7 9h3c5 0 8-4 8-10C19 5 15 1 10 1ZM7 25c-3 0-4 3-4 5 0 4 3 6 7 6s7-2 7-6c0-3-2-5-5-5Z" />
            <path d="m5 8 5 3 5-3M5 14l5 3 5-3m-8 16 3 2 3-2" fill="none" stroke="var(--loading-tread, #f8ead5)" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        ))}
      </span>
      <span>{label}</span>
    </div>
  );
}
