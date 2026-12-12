import { CatalogLoading } from "@/components/CatalogLoading";
import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLang } from "@/lib/i18n";
import { inr } from "@/lib/modules";
import {
  BARGAIN_HEADINGS,
  BID_LIMIT,
  firstOfferMinimum,
  receivedDeal,
  validOffer,
  type CatalogDeal,
} from "@/lib/catalog-bargain";
import { bargainClient } from "@/lib/catalog-cart";
import { getBargain, makeBargain } from "@/lib/catalog-bargain.functions";
import type { CatalogProduct } from "@/lib/catalog.functions";
import { DealTimer } from "./DealTimer";
import { useDealSeconds, useBargainRetrySeconds } from "@/lib/use-deal-seconds";
import styles from "./commerce.module.css";
export function BargainSheet({
  product,
  variantId,
  onClose,
  onAccept,
  onListedPrice,
  onQuote,
  motionEnabled = true,
}: {
  product: CatalogProduct;
  variantId: string;
  onClose: () => void;
  onListedPrice: () => void;
  onAccept: (deal: CatalogDeal) => void;
  onQuote: (deal: CatalogDeal) => void;
  motionEnabled?: boolean;
}) {
  const { t } = useLang();
  const [offer, setOffer] = useState("");
  const [deal, setDeal] = useState<CatalogDeal | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const sent = useRef(false);
  const restarting = useRef(false);
  const quoteHandler = useRef(onQuote);
  quoteHandler.current = onQuote;
  const limit = deal ? (deal.bid_limit === 4 ? 4 : deal.bid_limit === 3 ? 3 : 2) : BID_LIMIT;
  const firstBid = !deal || deal.attempts === 0;
  const minimum = firstOfferMinimum(product.price);
  const amount = validOffer(offer, product.price);
  const belowMinimum = firstBid && amount !== null && amount < minimum;
  const seconds = useDealSeconds(deal);
  const retrySeconds = useBargainRetrySeconds(deal);
  const retryAvailable =
    !!deal?.cooldown_supported &&
    !!deal.retry_at &&
    retrySeconds === 0 &&
    !deal.order_placed &&
    seconds === 0;

  const matches = !deal || deal.variant_id === variantId;
  const size = product.sizes.find((s) => s.id === variantId);
  useEffect(() => {
    let live = true;
    const started = Date.now();
    Promise.resolve()
      .then(() => getBargain({ data: { variantId, client: bargainClient() } }))
      .then(
        (result) => {
          if (live && result) {
            const fresh = receivedDeal(result, started);
            setDeal(fresh);
            if (!fresh.order_placed) quoteHandler.current(fresh);
            if (fresh.listed_price !== product.price)
              window.dispatchEvent(new Event("solestack-catalog-refresh"));
          }
        },
        () => {
          if (live) setError("Bargaining is unavailable. You can still order at the listed price.");
        },
      )
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [variantId, product.price]);
  async function bid() {
    const amount = validOffer(offer, product.price);
    if (!amount || sent.current || (firstBid && amount < minimum)) return;
    sent.current = true;
    setBusy(true);
    setError("");
    const started = Date.now();
    try {
      const result = await makeBargain({
        data: {
          variantId,
          client: bargainClient(),
          offer: amount,
          ...(restarting.current ? { restart: true } : {}),
        },
      });
      const fresh = receivedDeal(result, started);
      setDeal(fresh);
      if (!fresh.order_placed) quoteHandler.current(fresh);
      if (fresh.listed_price !== product.price)
        window.dispatchEvent(new Event("solestack-catalog-refresh"));
      setEditing(false);
      restarting.current = false;
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      sent.current = false;
    }
  }
  const heading = deal?.order_placed
    ? "This deal is linked to an order."
    : deal && !loading && seconds === 0
      ? "This offer has expired."
      : !size?.available
        ? "This selection is unavailable."
        : !matches
          ? "A different selection."
          : deal
            ? deal.duplicate
              ? "You’ve already made this offer."
              : BARGAIN_HEADINGS[deal.state][deal.heading % 3]!
            : "Let’s find your price.";
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent
        className={styles["sheet"]}
        data-motion={motionEnabled}
        aria-describedby={undefined}
        onEscapeKeyDown={(e) => busy && e.preventDefault()}
        onInteractOutside={(e) => busy && e.preventDefault()}
      >
        <div className={styles["body"]}>
          <DialogTitle className={styles["heading"]}>{t(heading)}</DialogTitle>
          <div className={styles["product"]}>
            {product.image && <img src={product.image} alt="" />}
            <div>
              <strong data-no-translate>
                {product.brand} {product.article}
              </strong>
              <p>
                <span data-no-translate>{product.color}</span> · {t("Size")}{" "}
                <span data-no-translate>{size?.size}</span>
              </p>
            </div>
          </div>
          <p className="flex justify-between border-y py-2 text-sm">
            <span>{t("Listed price")}</span>
            <strong>{inr(deal?.listed_price ?? product.price)}</strong>
          </p>
          {(loading || busy) && <CatalogLoading compact label={t(busy ? "Checking…" : "Loading…")} motionEnabled={motionEnabled} />}
          {deal && (
            <>
              <div className={styles["counter"]}>
                <small>
                  {t(
                    deal.state === "accepted"
                      ? "YOUR AGREED PRICE"
                      : deal.attempts >= limit
                        ? "FINAL COUNTER-OFFER"
                        : "OUR COUNTER-OFFER",
                  )}
                </small>
                <strong>{inr(deal.price)}</strong>
                <p>
                  {t("You save")} {inr(deal.listed_price - deal.price)}
                </p>
              </div>
              <p className="text-sm">
                {t("Your offer")}: <strong>{inr(deal.duplicate_offer ?? deal.offer)}</strong>
              </p>
              {deal.duplicate && (
                <p role="status" className="text-sm">
                  {t(
                    deal.attempts < limit
                      ? "Enter a different amount or accept the current counter."
                      : "All bids have been used. Accept the current counter before it expires.",
                  )}
                </p>
              )}
            </>
          )}
          {!loading && (!deal || editing) && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void bid();
              }}
              className="grid gap-3"
            >
              <label className="grid gap-2 text-sm font-medium">
                {t("Your offer")}
                <Input
                  autoFocus
                  inputMode="decimal"
                  aria-label={t("Your offer")}
                  value={offer}
                  maxLength={12}
                  onChange={(e) => setOffer(e.target.value)}
                  placeholder="₹"
                  className="h-14 text-2xl"
                  disabled={busy}
                />
              </label>
              {firstBid && (
                <p className="text-xs text-muted-foreground">
                  <span>{t("First offer minimum")}</span>: <strong>{inr(minimum)}</strong>{" "}
                  <span>{t("(75% of listed price)")}</span>
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                {t(
                  deal
                    ? deal.attempts === limit - 1
                      ? "Last chance. Enter a different amount."
                      : "You can make another offer."
                    : "Four chances to find your price.",
                )}
              </p>
              <Button
                disabled={
                  busy ||
                  !amount ||
                  belowMinimum ||
                  (!!deal && (deal.attempts >= limit || deal.order_placed))
                }
                className="h-12"
              >
                {t(busy ? "Checking…" : "Send my offer")}
              </Button>
            </form>
          )}
          {!matches && (
            <p className="text-xs">
              {t(
                "Your previous quote belongs to another size. Changing size does not reset your bids.",
              )}
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {t(error)}
            </p>
          )}
          <p className="text-center text-xs text-muted-foreground">
            {t("Additional offers cannot be combined.")}
          </p>
          <p className="text-center text-xs text-muted-foreground">
            {t(
              "After the final price expires, there is a 30-minute cooldown before bargaining again.",
            )}
          </p>
        </div>
        {deal && (
          <footer className={styles["footer"]}>
            {(!deal.retry_at || seconds > 0 || deal.order_placed) && <DealTimer deal={deal} />}
            {!!deal.retry_at && seconds === 0 && retrySeconds > 0 && !deal.order_placed && (
              <div className={styles["timer"]} data-bargain-cooldown>
                <div>
                  <strong>{t("Product cooldown")}</strong>
                  <span>{t("You can bargain on other products meanwhile.")}</span>
                </div>
                <time aria-label={t("Cooldown remaining")} dateTime={`PT${retrySeconds}S`}>
                  {Math.floor(retrySeconds / 60)
                    .toString()
                    .padStart(2, "0")}
                  :{(retrySeconds % 60).toString().padStart(2, "0")}
                </time>
              </div>
            )}
            <Button
              className="h-12"
              disabled={
                seconds === 0 ||
                !!deal.order_placed ||
                busy ||
                !matches ||
                !size?.available ||
                deal.listed_price !== product.price
              }
              onClick={() => onAccept(deal)}
            >
              {t("Accept price & continue")} · {inr(deal.price)}
            </Button>
            {deal.attempts < limit &&
              deal.state !== "accepted" &&
              !deal.order_placed &&
              (seconds > 0 || deal.cooldown_supported) &&
              !editing && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setOffer("");
                    setEditing(true);
                  }}
                >
                  {t("Revise my offer")}
                </Button>
              )}
            {deal.order_placed && (
              <p role="status" className="text-xs">
                {t("Track your saved order before making another offer.")}
              </p>
            )}
            {!!deal.retry_at && seconds === 0 && !deal.order_placed && (
              <Button
                variant="outline"
                className="min-h-11"
                disabled={!retryAvailable || busy}
                onClick={() => {
                  restarting.current = true;
                  setDeal(null);
                  setEditing(false);
                  setOffer("");
                  setError("");
                }}
              >
                {t("Start a new bargain")}
              </Button>
            )}
            <button
              type="button"
              className="min-h-11 text-xs underline underline-offset-4"
              onClick={onListedPrice}
            >
              {t("Keep listed price")}
            </button>
          </footer>
        )}
      </DialogContent>
    </Dialog>
  );
}
