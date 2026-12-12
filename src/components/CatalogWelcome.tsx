import { useEffect, useRef, useState } from "react";
import { ArrowRight, X } from "lucide-react";
import { useLang } from "@/lib/i18n";
import styles from "./catalog-welcome.module.css";

const seenKey = "solestack-catalog-fullscreen-welcome-v1";
let shownInDocument = false;

export function CatalogWelcome({ shopName, motionEnabled }: { shopName: string; motionEnabled: boolean }) {
  const [visible, setVisible] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const { lang } = useLang();

  useEffect(() => {
    const { search, hash } = window.location;
    const params = new URLSearchParams(search);
    // Shared products and tracking links open their destination directly.
    if (shownInDocument || hash || params.has("product") || params.has("track")) return;
    try {
      if (localStorage.getItem(seenKey)) return;
    } catch {
      // A storage-blocked browser can still show the intro once per document.
    }
    setVisible(true);
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (!visible || !element || element.open) return;
    element.showModal();
    shownInDocument = true;
    try {
      localStorage.setItem(seenKey, "1");
    } catch {
      // The document flag covers repeat navigation when storage is blocked.
    }
  }, [visible]);

  function dismiss() {
    dialog.current?.close();
    setVisible(false);
  }

  if (!visible) return null;
  const wordmark = /^(.*\S)\s+(footwear)$/i.exec(shopName);
  const copy = lang === "hindi"
    ? { first: "अच्छी चीज़ें", second: "जोड़ी में आती हैं।", action: "कलेक्शन देखें", dismiss: "स्वागत संदेश बंद करें" }
    : lang === "hinglish"
      ? { first: "Acchi cheezein", second: "jodi mein aati hain.", action: "Collection dekho", dismiss: "Welcome band karein" }
      : { first: "Good things", second: "come in pairs.", action: "Step Inside", dismiss: "Dismiss welcome" };

  return (
    <dialog ref={dialog} className={styles["welcome"]} data-motion={motionEnabled} aria-label={shopName} onClose={() => setVisible(false)}>
      <div className={styles["screen"]}>
        <svg className={styles["laces"]} viewBox="0 0 340 320" preserveAspectRatio="none" fill="none" aria-hidden="true">
          <g className={styles["eyelets"]} stroke="currentColor" strokeWidth="2">
            {[25, 80, 135, 190, 245, 300].map(y => (
              <g key={y}><circle cx="54" cy={y} r="8" /><circle cx="286" cy={y} r="8" /></g>
            ))}
          </g>
          <g className={styles["strands"]} strokeLinecap="round" strokeWidth="7">
            <path pathLength="1" d="M54 25C54 56 286 48 286 80S54 104 54 135 286 158 286 190S54 214 54 245 286 269 286 300" />
            <path pathLength="1" d="M286 25C286 56 54 48 54 80S286 104 286 135 54 158 54 190S286 214 286 245 54 269 54 300" />
          </g>
        </svg>
        <div className={styles["content"]}>
          <h2>{copy.first} <em>{copy.second}</em></h2>
          <p className={styles["wordmark"]} data-no-translate>{wordmark ? <>{wordmark[1]} <span>{wordmark[2]}</span></> : shopName}</p>
          <a className={styles["action"]} href="#catalog-products" onClick={dismiss}>{copy.action}<ArrowRight size={16} aria-hidden="true" /></a>
        </div>
        <button type="button" className={styles["dismiss"]} onClick={dismiss} aria-label={copy.dismiss}><X size={20} /></button>
      </div>
    </dialog>
  );
}
