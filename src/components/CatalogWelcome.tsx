import { useEffect, useState } from "react";
import { ArrowRight, X } from "lucide-react";
import { useLang } from "@/lib/i18n";
import styles from "./catalog-welcome.module.css";

const seenKey = "solestack-catalog-welcome-v1";

export function CatalogWelcome({ shopName, motionEnabled }: { shopName: string; motionEnabled: boolean }) {
  const [visible, setVisible] = useState(false);
  const { lang } = useLang();

  useEffect(() => {
    // Shared product, tracking, and anchor visits should go straight to their destination.
    if (window.location.search || window.location.hash) return;
    try {
      if (sessionStorage.getItem(seenKey)) return;
      sessionStorage.setItem(seenKey, "1");
    } catch {
      // Browsing still works if this device blocks session storage.
    }
    setVisible(true);
  }, []);

  if (!visible) return null;
  const copy = lang === "hindi"
    ? { first: "अच्छी चीज़ें", second: "जोड़ी में आती हैं।", action: "कलेक्शन देखें", dismiss: "स्वागत संदेश बंद करें" }
    : lang === "hinglish"
      ? { first: "Acchi cheezein", second: "jodi mein aati hain.", action: "Collection dekho", dismiss: "Welcome band karein" }
      : { first: "Good things", second: "come in pairs.", action: "Step Inside", dismiss: "Dismiss welcome" };

  return (
    <section className={styles["welcome"]} data-motion={motionEnabled} aria-label={shopName}>
      <svg className={styles["laces"]} viewBox="0 0 340 220" fill="none" aria-hidden="true">
        <g className={styles["eyelets"]} stroke="currentColor" strokeWidth="2">
          {[25, 80, 135, 190].map(y => (
            <g key={y}><circle cx="54" cy={y} r="8" /><circle cx="286" cy={y} r="8" /></g>
          ))}
        </g>
        <g className={styles["strands"]} strokeLinecap="round" strokeWidth="7">
          <path pathLength="1" d="M54 25C54 56 286 48 286 80S54 104 54 135 286 158 286 190" />
          <path pathLength="1" d="M286 25C286 56 54 48 54 80S286 104 286 135 54 158 54 190" />
        </g>
      </svg>
      <button type="button" className={styles["dismiss"]} onClick={() => setVisible(false)} aria-label={copy.dismiss}><X size={18} /></button>
      <div className={styles["content"]}>
        <h2>{copy.first}<em>{copy.second}</em></h2>
        <p className={styles["wordmark"]} data-no-translate>{shopName}</p>
        <a className={styles["action"]} href="#catalog-products">{copy.action}<ArrowRight size={16} aria-hidden="true" /></a>
      </div>
    </section>
  );
}
