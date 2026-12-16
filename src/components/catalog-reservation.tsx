import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { ArrowUpRight, Clock, Package, Pause, Play } from "lucide-react";
import { DialogTitle } from "@/components/ui/dialog";
import { CatalogPaymentProof } from "@/components/catalog-payment-proof";
import type { CatalogProduct, BookingResult } from "@/lib/catalog.functions";
import { useLang } from "@/lib/i18n";
import { inr } from "@/lib/modules";
import css from "./catalog-reservation.module.css";

const COPY = {
  english: {
    eyebrow: "A GOOD PAIR. KEPT FOR YOU.",
    title: "Your pair is reserved.",
    subtitle: "Complete payment to confirm your order.",
    pending: "PAYMENT PENDING",
    notConfirmed: "Order is not confirmed yet",
    instructions:
      "Pay, then send the screenshot on WhatsApp. The store will verify and confirm your order.",
    pause: "Pause animation",
    resume: "Resume animation",
    order: "Order no.",
    size: "Selected size",
    price: "Product price",
    coupon: "Coupon discount",
    advance: "Advance to pay now",
    total: "Total to pay",
    rest: "Balance at pickup",
    delivery: "Delivery charge",
    free: "Free",
    deadline: "Pay within 30 minutes to keep this reservation.",
    pay: "Pay with UPI",
    track: "Track order",
    close: "Close",
    paymentMissing: "Payment details are unavailable. Contact the store with your order number.",
    contact: "Contact store",
    photo: "Selected product photo",
    noPhoto: "Your selected pair",
    proofMissing: "After paying, contact the store with your order number and payment screenshot.",
    pickup: "Store pickup",
    local: "Local delivery",
    outside: "Outside Jabalpur delivery",
  },
  hindi: {
    eyebrow: "आपकी पसंद की जोड़ी, आपके लिए सुरक्षित।",
    title: "आपकी जोड़ी आरक्षित है।",
    subtitle: "ऑर्डर पक्का करने के लिए भुगतान करें।",
    pending: "भुगतान बाकी है",
    notConfirmed: "ऑर्डर अभी पक्का नहीं हुआ है",
    instructions: "भुगतान करके WhatsApp पर स्क्रीनशॉट भेजें। दुकान जाँच के बाद ऑर्डर पक्का करेगी।",
    pause: "एनिमेशन रोकें",
    resume: "एनिमेशन चलाएँ",
    order: "ऑर्डर नं.",
    size: "चुना गया साइज़",
    price: "प्रोडक्ट की कीमत",
    coupon: "कूपन की छूट",
    advance: "अभी देना है (एडवांस)",
    total: "कुल भुगतान",
    rest: "दुकान पर बाकी",
    delivery: "डिलीवरी शुल्क",
    free: "मुफ़्त",
    deadline: "आरक्षण बनाए रखने के लिए 30 मिनट में भुगतान करें।",
    pay: "UPI से भुगतान करें",
    track: "ऑर्डर ट्रैक करें",
    close: "बंद करें",
    paymentMissing: "भुगतान की जानकारी उपलब्ध नहीं है। ऑर्डर नंबर के साथ दुकान से संपर्क करें।",
    contact: "दुकान से संपर्क करें",
    photo: "चुने गए प्रोडक्ट की तस्वीर",
    noPhoto: "आपकी चुनी हुई जोड़ी",
    proofMissing: "भुगतान के बाद ऑर्डर नंबर और भुगतान का स्क्रीनशॉट दुकान को भेजें।",
    pickup: "दुकान से लेना",
    local: "लोकल डिलीवरी",
    outside: "जबलपुर के बाहर डिलीवरी",
  },
  hinglish: {
    eyebrow: "AAPKA PASANDIDA PAIR. AAPKE LIYE RESERVED.",
    title: "Aapka pair reserved hai.",
    subtitle: "Order confirm karne ke liye payment karein.",
    pending: "PAYMENT BAAKI HAI",
    notConfirmed: "Order abhi confirm nahi hua hai",
    instructions:
      "Pay karke WhatsApp par screenshot bhejein. Dukaan verify karke order confirm karegi.",
    pause: "Animation rokein",
    resume: "Animation chalayen",
    order: "Order no.",
    size: "Selected size",
    price: "Product ki price",
    coupon: "Coupon discount",
    advance: "Abhi dena hai (advance)",
    total: "Total payment",
    rest: "Pickup par baaki",
    delivery: "Delivery charge",
    free: "Free",
    deadline: "Reservation rakhne ke liye 30 minute mein payment karein.",
    pay: "UPI se pay karo",
    track: "Order track karo",
    close: "Band karo",
    paymentMissing:
      "Payment details nahi mil sakin. Order number ke saath store se contact karein.",
    contact: "Store se contact karein",
    photo: "Selected product ki photo",
    noPhoto: "Aapka selected pair",
    proofMissing: "Payment ke baad order number aur payment screenshot store ko bhejein.",
    pickup: "Dukaan se lena",
    local: "Local delivery",
    outside: "Jabalpur ke bahar delivery",
  },
};

/** Saved reservation only: never imply that a UPI payment has been verified. */
export function CatalogReservation({
  product,
  result,
  upi,
  proof,
  motionEnabled,
  dark,
  onClose,
  onTrack,
}: {
  product: CatalogProduct;
  result: BookingResult;
  upi: string;
  proof: string | null;
  motionEnabled: boolean;
  dark: boolean;
  onClose: () => void;
  onTrack: () => void;
}) {
  const { lang } = useLang();
  const copy = COPY[lang];
  const reduced = useReducedMotion();
  const motion = motionEnabled && !reduced;
  const [guide, setGuide] = useState(false);
  const [failedPhoto, setFailedPhoto] = useState(false);
  const [opaque, setOpaque] = useState(true);
  const [cors, setCors] = useState(true);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const update = () => setHidden(document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  const shop = result.shop.trim() || "Footwear Store";
  const split = /^(.+?)\s+footwear$/i.exec(shop);
  const name = split?.[1] ?? shop;
  const subtitle = split ? "FOOTWEAR" : "";
  const brand =
    product.brand && result.product.startsWith(product.brand + " ") ? product.brand : "";
  const title = brand ? result.product.slice(brand.length + 1) : result.product;
  const pickup = result.fulfillment === "pickup";
  const discount = Number(result.coupon_discount ?? 0);
  const photo = failedPhoto ? null : product.image;
  function inspectPhoto(img: HTMLImageElement) {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, 64, 64);
      const bytes = ctx.getImageData(0, 0, 64, 64).data;
      let transparent = 0;
      for (let i = 3; i < bytes.length; i += 4) if (bytes[i]! < 30) transparent++;
      setOpaque(transparent / 4096 < 0.1);
    } catch {
      setOpaque(true);
    }
  }
  return (
    <main
      className={css["experience"] + (motion ? " " + css["animate"] : "")}
      data-order-success
      data-motion={motion}
      data-animation-paused={paused || hidden}
      data-theme={dark ? "dark" : "light"}
      data-no-translate
    >
      <header className={css["topbar"]}>
        {motion && (
          <button
            type="button"
            className={css["motion-toggle"]}
            aria-label={paused ? copy.resume : copy.pause}
            aria-pressed={paused}
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
          </button>
        )}
        <div className={css["wordmark"]}>
          {name}
          {subtitle && <span>{subtitle}</span>}
        </div>
      </header>
      {guide && proof ? (
        <section className={css.content} key="guide">
          <DialogTitle className={css.headline}>
            {copy.order} {result.booking_no}
          </DialogTitle>
          <p className={css.variant}>
            {title} · {copy.size} {result.size}
          </p>
          <div className={css.guide}>
            <CatalogPaymentProof language={lang} whatsappUrl={proof} />
          </div>
          <button className={css.track} onClick={() => setGuide(false)}>
            ← {copy.order}
          </button>
        </section>
      ) : (
        <section className={css["content"]}>
          <DialogTitle className={css["headline"]}>{copy.title}</DialogTitle>
          <p className={css["sub"]}>{copy.subtitle}</p>
          <p className={css["pending"]} role="status">
            <span className={css["dot"]} />
            {copy.pending}
          </p>
          <p className={css["order-ref"]}>
            {copy.order} <b>{result.booking_no}</b>
          </p>
          <div
            className={css.pass}
            data-image-kind={!photo ? "missing" : opaque ? "opaque" : "transparent"}
          >
            <div className={css.frame}>
              {photo ? (
                <img
                  className={css["shoe"]}
                  src={photo}
                  crossOrigin={cors ? "anonymous" : undefined}
                  alt={`${result.product} — ${copy.photo}`}
                  onLoad={(e) => inspectPhoto(e.currentTarget)}
                  onError={() => {
                    if (cors) {
                      setCors(false);
                      setOpaque(true);
                    } else setFailedPhoto(true);
                  }}
                />
              ) : (
                <span className={css["photo-fallback"]}>
                  <Package aria-hidden="true" />
                  <span>{copy.noPhoto}</span>
                </span>
              )}
            </div>
            <div className={css.stub}>
              <span>{copy.size}</span>
              <strong>{result.size}</strong>
              <span>{copy[result.fulfillment]}</span>
            </div>
          </div>
          <div className={css["product-meta"]}>
            {brand && <p className={css["brand"]}>{brand}</p>}
            <h3>{title}</h3>
            <p className={css["variant"]}>
              {product.color && (
                <>
                  <span>{product.color}</span> ·{" "}
                </>
              )}
              {copy.size} <strong>{result.size}</strong> · {copy[result.fulfillment]}
            </p>
          </div>
          <div className={css["receipt"]}>
            <div className={css["row"]}>
              <span>{copy.price}</span>
              <strong>{inr(Number(result.price) + discount)}</strong>
            </div>
            {discount > 0 && (
              <div className={css["row"]}>
                <span>
                  {copy.coupon}
                  {result.coupon_code ? ` · ${result.coupon_code}` : ""}
                </span>
                <strong>− {inr(discount)}</strong>
              </div>
            )}
            {!pickup && (
              <div className={css["row"]}>
                <span>{copy.delivery}</span>
                <strong>
                  {result.delivery_charge ? inr(Number(result.delivery_charge)) : copy.free}
                </strong>
              </div>
            )}
            <div className={css["row"] + " " + css["highlight"]}>
              <span>{pickup ? copy.advance : copy.total}</span>
              <strong>{inr(Number(result.advance))}</strong>
            </div>
            {pickup && (
              <div className={css["row"] + " " + css["total-rest"]}>
                <span>{copy.rest}</span>
                <strong>{inr(Math.max(0, Number(result.price) - Number(result.advance)))}</strong>
              </div>
            )}
          </div>
          <p className={css["deadline"]}>
            <Clock aria-hidden="true" />
            {copy.deadline}
          </p>
        </section>
      )}
      <footer className={css["payment-dock"]} data-reservation-payment-actions>
        <div className={css["dock-inner"]}>
          <div className={css["dock-status"]}>
            <span>{copy.notConfirmed}</span>
            <strong>{inr(Number(result.advance))}</strong>
          </div>
          {!guide && (
            <div className={css["dock-buttons"]}>
              {result.upi_id && upi ? (
                <a
                  className={css["pay"]}
                  href={upi}
                  onClick={() => { if (proof) setGuide(true); }}
                  aria-label={copy.pay}
                >
                  <span>
                    {copy.pay} · {inr(Number(result.advance))}
                  </span>
                  <ArrowUpRight aria-hidden="true" />
                </a>
              ) : (
                <p role="alert" className={css["helper"]}>
                  {copy.paymentMissing}
                </p>
              )}
              <div className={css["proof-wrapper"]}>
                {proof ? (
                  <CatalogPaymentProof language={lang} whatsappUrl={proof} compact />
                ) : (
                  <p className={css["helper"]}>{copy.proofMissing}</p>
                )}
              </div>
            </div>
          )}
          {!guide && <p className={css["dock-note"]}>{copy.instructions}</p>}
          <div className={css["actions"]}>
            <button type="button" className={css["track"]} onClick={onTrack}>
              {copy.track}
            </button>
            <button type="button" className={css["track"]} onClick={onClose}>
              {copy.close}
            </button>
          </div>
        </div>
      </footer>
    </main>
  );
}
