import { useEffect, useRef, useState } from "react";
import { Check, ChevronRight, Copy } from "lucide-react";
import type { CatalogProduct, CatalogOffer } from "@/lib/catalog.functions";
import { useLang } from "@/lib/i18n";
import { inr } from "@/lib/modules";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { promotionCalendar, promoImageSource, type PromoCampaign } from "@/lib/catalog-promotion";
import { PromotionCountdown } from "./PromotionCountdown";
import { PromotionMotion } from "./PromotionMotion";
import styles from "./catalog-offer-ticket.module.css";

const COPY = {
  english: {
    label: "Store offer",
    details: "Offer details",
    copy: "Copy",
    copied: "Copied",
    code: "Coupon code",
    off: "OFF",
    orders: "Orders",
    max: "Max",
    cap: "Maximum discount",
    minimum: "Minimum order",
    use: "Enter this code at checkout. Eligibility and the discount are confirmed before you place the order.",
    failed: "Could not copy. Select the code below and copy it manually.",
    message: "View offer details",
  },
  hindi: {
    label: "दुकान का ऑफ़र",
    details: "ऑफ़र की जानकारी",
    copy: "कॉपी",
    copied: "कॉपी हो गया",
    code: "कूपन कोड",
    off: "छूट",
    orders: "ऑर्डर",
    max: "अधिकतम",
    cap: "अधिकतम छूट",
    minimum: "न्यूनतम ऑर्डर",
    use: "चेकआउट पर यह कोड भरें। ऑर्डर देने से पहले पात्रता और छूट की पुष्टि होगी।",
    failed: "कॉपी नहीं हुआ। नीचे कोड चुनकर खुद कॉपी करें।",
    message: "ऑफ़र की जानकारी देखें",
  },
  hinglish: {
    label: "Store offer",
    details: "Offer ki details",
    copy: "Copy",
    copied: "Copied",
    code: "Coupon code",
    off: "OFF",
    orders: "Order",
    max: "Max",
    cap: "Maximum discount",
    minimum: "Minimum order",
    use: "Checkout par yeh code bharein. Order place karne se pehle eligibility aur discount confirm hoga.",
    failed: "Copy nahi hua. Neeche code select karke manually copy karein.",
    message: "Offer ki details dekhein",
  },
};
export function CatalogOfferTicket({
  offer,
  motionEnabled,
  campaign,
  phase = "live",
  now = Date.now(),
  products = [],
  onProduct,
  onShop,
  clock,
  imageUrls = {},
}: {
  offer: NonNullable<CatalogOffer>;
  motionEnabled: boolean;
  imageUrls?: Record<string, string>;
  campaign?: PromoCampaign;
  phase?: "advance" | "live";
  now?: number;
  clock?: { server: number; monotonic: number };
  products?: CatalogProduct[];
  onProduct?: (p: CatalogProduct) => void;
  onShop?: () => void;
}) {
  const { lang } = useLang();
  const copy = COPY[lang];
  const root = useRef<HTMLElement>(null),
    field = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false),
    [copied, setCopied] = useState(false),
    [busy, setBusy] = useState(false),
    [manual, setManual] = useState(false);
  const [seen, setSeen] = useState(false),
    [hidden, setHidden] = useState(false);
  const labels = {
    english: {
      upcoming: "Upcoming",
      live: "Live now",
      starts: "Starts in",
      ends: "Ends in",
      calendar: "Add calendar reminder",
      shop: "Shop the offer",
      men: "Men’s edit",
      women: "Women’s edit",
      all: "Store edit",
      calendarNote: "Download and import into your calendar.",
    },
    hindi: {
      upcoming: "जल्द आ रहा है",
      live: "अभी चालू है",
      starts: "शुरू होने में",
      ends: "समाप्त होने में",
      calendar: "कैलेंडर में जोड़ें",
      shop: "ऑफ़र देखें",
      men: "पुरुषों का कलेक्शन",
      women: "महिलाओं का कलेक्शन",
      all: "दुकान का कलेक्शन",
      calendarNote: "फ़ाइल डाउनलोड करके अपने कैलेंडर में जोड़ें।",
    },
    hinglish: {
      upcoming: "Jald aa raha hai",
      live: "Abhi live",
      starts: "Shuru hone mein",
      ends: "Khatam hone mein",
      calendar: "Calendar reminder jodein",
      shop: "Offer dekhein",
      men: "Men’s edit",
      women: "Women’s edit",
      all: "Store edit",
      calendarNote: "Download karke apne calendar mein import karein.",
    },
  }[lang];
  const image = campaign?.[phase].image;
  const [failedImage, setFailedImage] = useState("");
  const imageSrc = promoImageSource(image, imageUrls);
  const missingKey = image && "path" in image ? `missing:${image.path}` : "";
  const waitingForImage = !!missingKey && !imageSrc && failedImage !== missingKey;
  const custom = waitingForImage || (!!imageSrc && failedImage !== imageSrc);
  useEffect(() => {
    if (!missingKey || imageSrc) return;
    const timeout = setTimeout(() => setFailedImage(missingKey), 2000);
    return () => clearTimeout(timeout);
  }, [missingKey, imageSrc]);
  useEffect(() => {
    const retry = () => {
      if (!document.hidden) setFailedImage("");
    };
    window.addEventListener("online", retry);
    document.addEventListener("visibilitychange", retry);
    return () => {
      window.removeEventListener("online", retry);
      document.removeEventListener("visibilitychange", retry);
    };
  }, []);
  const schedule = campaign?.schedule;
  const target = schedule ? (phase === "advance" ? schedule.startsAt : schedule.endsAt) : null;
  const audience = campaign?.audience ?? "all";
  const artworkProducts = products.filter((p) => campaign?.productIds.includes(p.id)).slice(0, 2);
  const code = phase === "live" ? offer.code?.trim() || "" : "";
  const golden = !custom && campaign?.[phase].layout === "golden";
  const design = golden ? campaign[phase].variant ?? "golden" : undefined;
  const [offscreen, setOffscreen] = useState(false);
  const priceCode = offer.code?.trim() || "";
  const value = Number(offer.value),
    minimum = Number(offer.min_bill),
    cap = Number(offer.max_discount);
  const hasCap = offer.max_discount !== null && Number.isFinite(cap) && cap >= 0;
  const hasValue = !!priceCode && Number.isFinite(value) && value > 0 && (!hasCap || cap > 0);
  const flatValue = hasCap ? Math.min(value, cap) : value;
  const amount = hasValue
    ? `${offer.kind === "percent" ? `${value}%` : inr(flatValue)} ${copy.off}`
    : offer.subtitle?.trim() || copy.message;
  const terms = [
    minimum > 0 ? `${copy.orders} ${inr(minimum)}+` : "",
    hasCap ? `${copy.max} ${inr(cap)} ${copy.off}` : "",
  ]
    .filter(Boolean)
    .join(" · ");
  useEffect(() => {
    setCopied(false);
    setManual(false);
    setOpen(false);
  }, [code, offer.title, offer.value, offer.min_bill, offer.max_discount]);
  useEffect(() => {
    const sync = () => setHidden(document.hidden);
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);
  useEffect(() => {
    if (!motionEnabled || hidden || (seen && !golden) || !root.current) return;
    if (typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (golden) setOffscreen(!entries[0]?.isIntersecting);
        if (entries[0]?.isIntersecting) {
          setSeen(true);
          if (!golden) observer.disconnect();
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(root.current);
    return () => observer.disconnect();
  }, [motionEnabled, hidden, seen, golden]);
  async function copyCode() {
    if (!code || busy) return;
    setBusy(true);
    setCopied(false);
    setManual(false);
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setManual(true);
      setOpen(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <section
        ref={root}
        className={styles["ticket"]}
        aria-label={copy.label}
        data-catalog-offer-ticket
        data-custom={!!custom}
        data-gold={golden}
        data-products={artworkProducts.length}
        data-layout={campaign?.[phase].layout ?? "split"}
        data-phase={phase}
        data-motion={motionEnabled && seen}
        data-design={design}
        data-paused={hidden || (golden && offscreen)}
        data-no-translate
      >
        {!custom && !golden && <PromotionMotion enabled={motionEnabled} />}
        <div className={styles["topline"]}>
          <span className={styles["badge"]}>
            {phase === "advance"
              ? labels.upcoming
              : hasValue || campaign
                ? labels.live
                : copy.label}
          </span>
          {campaign && <span>{labels[audience]}</span>}
        </div>
        <div className={styles["offerbody"]}>
          <button
            type="button"
            className={styles["summary"]}
            aria-label={copy.details}
            onClick={() => setOpen(true)}
          >
            <span className={styles["eyebrow"]} title={offer.title}>
              {golden ? offer.title || copy.label : (() => {
                const words = (offer.title || copy.label).trim().split(/\s+/);
                const lines = words.reduce<string[][]>((out, word) => {
                  const last = out[out.length - 1];
                  if (last && last.join(" ").length + word.length < 13) last.push(word);
                  else out.push([word]);
                  return out;
                }, []);
                if (lines.length === 1 && words.length > 1) {
                  const mid = Math.ceil(words.length / 2);
                  return [words.slice(0, mid), words.slice(mid)].map((line, i) => (
                    <span key={i}>{line.join(" ")}</span>
                  ));
                }
                return lines.map((line, i) => <span key={i}>{line.join(" ")}</span>);
              })()}
            </span>
            <span className={styles["headline"]}>
              <strong>{amount}</strong>
              <ChevronRight aria-hidden="true" />
            </span>
            {terms && <span className={styles["terms"]}>{terms}</span>}
          </button>
        </div>
        {golden && (
          <div className={styles["stage"]} key={design}>
            <svg aria-hidden="true" className={styles["halo"]} viewBox="-120 -100 240 200" fill="none" stroke="currentColor">
              {design === "festive" || design === "rose" ?
                Array.from({length: 24}, (_, i) => (
                  <path key={i} transform={`rotate(${i * 15})`} d="M0 0 Q-33 -56 0 -99 Q33 -56 0 0 M0 -58 Q-10 -74 0 -88 Q10 -74 0 -58" />
                )) : design === "sprint" ?
                  Array.from({length: 9}, (_, i) => (
                    <path key={i} transform={`translate(${i * 32 - 160} 0)`} d="M-22 -66 L12 0 L-22 66" strokeWidth="10" />
                  )) :
                  [0, 8, -8, 15].map(angle => <ellipse key={angle} transform={`rotate(${angle - 18})`} rx="118" ry="47" />)}
            </svg>
            <div className={styles["dust"]} aria-hidden="true">
              {Array.from({length: 16}, (_, i) => (
                <i key={i} style={{ transform: `rotate(${i * 22.5}deg)` }} />
              ))}
            </div>
          <button
            type="button"
            className={styles["foil"]}
            onClick={() => code ? void copyCode() : setOpen(true)}
            disabled={busy}
            aria-label={code ? `${copy.copy} ${code}` : copy.details}
          >
            <svg viewBox="0 0 40 80" aria-hidden="true">
              <path fill="currentColor" d="M8 46C6 34-5 9 14 3Q37-3 36 21C35 36 24 39 26 46ZM9 51L27 51Q35 76 20 77Q5 77 9 51Z"/>
              <path fill="none" stroke="#ffdf86" strokeWidth="3" d="M4 15l14 6 18-8M4 25l14 6 17-8M6 35l12 6 13-7M8 58l10 4 11-5M8 67l10 4 11-5"/>
            </svg>
            <span>
              <strong>{code || (phase === "advance" ? labels.upcoming : copy.label)}</strong>
              {code && <small role="status">{copied ? copy.copied : copy.copy}</small>}
            </span>
          </button>
          </div>
        )}
        {custom ? (
          waitingForImage ? (
            <div
              className={styles["custom"]}
              style={{ aspectRatio: `${image!.width}/${image!.height}` }}
              aria-hidden="true"
            />
          ) : (
            <img
              className={styles["custom"]}
              src={imageSrc}
              width={image!.width}
              height={image!.height}
              loading="lazy"
              decoding="async"
              alt={offer.title}
              onError={() => setFailedImage(imageSrc)}
            />
          )
        ) : (
          <>
            {artworkProducts.length > 0 && (
              <div className={styles["products"]} data-count={artworkProducts.length}>
                {artworkProducts.map((p) => (
                  <button
                    key={p.id}
                    aria-label={`${p.brand} ${p.article} — ${inr(p.price)}`}
                    type="button"
                    onClick={() => onProduct?.(p)}
                    disabled={!onProduct}
                  >
                    {p.image && (
                      <img src={p.image} alt={p.article} loading="lazy" decoding="async" />
                    )}
                    <span>
                      {p.brand} {p.article}
                    </span>
                    <strong>{inr(p.price)}</strong>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        {offer.subtitle && hasValue && <p className={styles["message"]}>{offer.subtitle}</p>}
        {schedule && (
          <div className={styles["when"]}>
            <span>
              {new Date(schedule.startsAt).toLocaleString(lang === "hindi" ? "hi-IN" : "en-IN", {
                timeZone: "Asia/Kolkata",
                day: "numeric",
                month: "short",
                hour: "numeric",
                minute: "2-digit",
              })}{" "}
              IST
            </span>
            <span>
              {phase === "advance" ? labels.starts : labels.ends}{" "}
              {target && (
                <PromotionCountdown target={target} now={now} {...(clock ? { clock } : {})} />
              )}
            </span>
          </div>
        )}
        {code && !golden && (
          <div className={styles["coupon"]}>
            <button
              type="button"
              onClick={() => void copyCode()}
              disabled={busy}
              aria-label={`${copy.copy} ${copy.code}`}
              className={styles["copy"]}
            >
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied ? copy.copied : copy.copy}
            </button>
            <span className={styles["code"]}>{code}</span>
            <span role="status" className="sr-only">
              {copied ? copy.copied : ""}
            </span>
          </div>
        )}
        {phase === "advance" && schedule ? (
          <>
            <button
              className={styles["action"]}
              type="button"
              onClick={() => {
                const blob = new Blob(
                  [
                    promotionCalendar(
                      offer.title,
                      schedule.startsAt,
                      schedule.endsAt,
                      window.location.origin + "/catalog",
                    ),
                  ],
                  { type: "text/calendar;charset=utf-8" },
                );
                const url = URL.createObjectURL(blob),
                  a = document.createElement("a");
                a.href = url;
                a.download = "bhawani-sale.ics";
                a.click();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
              }}
            >
              {labels.calendar}
            </button>
            <p className={styles["calendarNote"]}>{labels.calendarNote}</p>
          </>
        ) : (
          phase === "live" &&
          onShop && (
            <button className={styles["action"]} type="button" onClick={onShop}>
              {labels.shop} <ChevronRight aria-hidden="true" />
            </button>
          )
        )}
      </section>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className={styles["dialog"]}
          data-no-translate
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            if (manual) {
              event.preventDefault();
              field.current?.focus();
              field.current?.select();
            }
          }}
        >
          <DialogHeader>
            <DialogTitle>{copy.details}</DialogTitle>
          </DialogHeader>
          <h3 className="break-words font-semibold">{offer.title || copy.label}</h3>
          {phase === "advance" && <p>{labels.upcoming}</p>}
          {hasValue && <p className="text-2xl font-bold">{amount}</p>}
          {offer.subtitle && <p className="break-words text-sm">{offer.subtitle}</p>}
          {minimum > 0 && (
            <p className="text-sm">
              {copy.minimum}: {inr(minimum)}
            </p>
          )}
          {hasCap && (
            <p className="text-sm">
              {copy.cap}: {inr(cap)}
            </p>
          )}
          {code && (
            <>
              <label className="space-y-1 text-sm">
                {copy.code}
                <Input
                  ref={field}
                  aria-label={copy.code}
                  value={code}
                  readOnly
                  onFocus={(event) => event.target.select()}
                />
              </label>
              {manual && (
                <p role="status" className="text-sm text-muted-foreground">
                  {copy.failed}
                </p>
              )}
              <Button onClick={() => void copyCode()} disabled={busy}>
                {copied ? copy.copied : copy.copy}
              </Button>
              <p className="text-xs text-muted-foreground">{copy.use}</p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
