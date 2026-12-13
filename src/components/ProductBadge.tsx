import { useEffect, useRef } from "react";
import { Crown, Star, Heart, ChevronsRight, Hourglass, Footprints, Gem } from "lucide-react";
import styles from "./product-badge.module.css";

export const badges = [
  ["favourite", "The Favourite", Crown],
  ["customer", "Customer Favourite", Star],
  ["loved", "Most Loved", Heart],
  ["popular", "The Popular Pick", ChevronsRight],
  ["almost", "Almost Gone", Hourglass],
  ["last", "Last Few Pairs", Footprints],
  ["limited", "Limited Pairs", Gem],
] as const;

let observer: IntersectionObserver | undefined;
export function ProductBadge({
  value,
  motion = true,
}: {
  value?: string | null;
  motion?: boolean;
}) {
  const badge = badges.find(([key]) => key === value);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !motion || typeof IntersectionObserver === "undefined") return;
    observer ??= new IntersectionObserver((entries) => {
      for (const entry of entries)
        entry.target.toggleAttribute("data-playing", entry.isIntersecting);
    });
    observer.observe(el);
    return () => {
      observer?.unobserve(el);
      el.removeAttribute("data-playing");
    };
  }, [motion, badge]);
  if (!badge) return null;
  const [key, title, Icon] = badge;
  return (
    <span ref={ref} className={styles["badge"]} data-kind={key} data-motion={motion} data-no-translate>
      <Icon aria-hidden="true" size={14} />
      <span>{title}</span>
    </span>
  );
}
