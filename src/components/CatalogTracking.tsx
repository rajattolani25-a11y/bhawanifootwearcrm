import { useState } from "react";
import { Check } from "lucide-react";
import { trackOrder, type TrackResult } from "@/lib/catalog.functions";
import { inr } from "@/lib/modules";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CatalogLoading } from "./CatalogLoading";
import styles from "./catalog-tracking.module.css";
const STEPS_PICKUP = ["pending", "confirmed", "packed", "picked"];
const STEPS_DELIVERY = ["pending", "confirmed", "packed", "shipped", "delivered"];
const STATUS_LABEL: Record<string, string> = {
  pending: "Order placed",
  confirmed: "Payment confirmed",
  packed: "Packed",
  shipped: "Out for delivery",
  delivered: "Delivered",
  picked: "Picked up",
  cancelled: "Cancelled",
  expired: "Cancelled (not paid)",
  refund_pending: "Cancelled — refund pending",
  refunded: "Refund sent (recorded)",
};
const TYPE_LABEL: Record<string, string> = {
  pickup: "Store pickup",
  local: "Local delivery",
  outside: "Outside Jabalpur delivery",
};
export default function TrackDialog({
  contact,
  dark,
  initial,
  onClose,
  motionEnabled,
}: {
  contact: string | null;
  dark: boolean;
  initial: string;
  onClose: () => void;
  motionEnabled: boolean;
}) {
  const [no, setNo] = useState(initial);
  const [mobile, setMobile] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [tracked, setR] = useState<
    TrackResult | import("@/lib/catalog-cart-checkout").CartOrderResult | undefined
  >(undefined);
  const cartTrack = tracked && "orders" in tracked ? tracked : null;
  const r = tracked && !cartTrack ? (tracked as TrackResult) : undefined;
  async function check() {
    setBusy(true);
    setR(undefined);
    setErr("");
    try {
      const x = await trackOrder({ data: { bookingNo: no, mobile: mobile.replace(/[\s-]/g, "") } });
      if (!x) setErr("No order found. Check the order no. and mobile number.");
      setR(x);
    } catch {
      setErr("No order found. Check the order no. and mobile number.");
    } finally {
      setBusy(false);
    }
  }
  const steps = r ? (r.fulfillment === "pickup" ? STEPS_PICKUP : STEPS_DELIVERY) : [];
  const closed = r && ["cancelled", "expired", "refund_pending", "refunded"].includes(r.status);
  const idx = r ? steps.indexOf(r.status) : -1;
  const when = (s: string) => r?.history?.filter((h) => h.status === s).pop()?.at;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        className={styles.panel}
        data-dark={dark}
        data-motion={motionEnabled}
        aria-describedby={undefined}
      >
        <DialogHeader>
          <DialogTitle>Track your order</DialogTitle>
        </DialogHeader>
        <p className="text-sm">Use the mobile number you entered when placing the order.</p>
        <Input
          aria-label="Order number"
          disabled={busy}
          value={no}
          onChange={(e) => {
            setR(undefined);
            setNo(e.target.value.toUpperCase());
          }}
          placeholder="Order no. (e.g. BK-1004-AB12)"
          className="h-11"
        />
        <Input
          aria-label="Mobile number"
          disabled={busy}
          value={mobile}
          onChange={(e) => {
            setR(undefined);
            setMobile(e.target.value);
          }}
          placeholder="Mobile number"
          inputMode="numeric"
          maxLength={14}
          className="h-11"
        />
        {err && <p className="text-sm text-destructive">{err}</p>}
        {busy && (
          <CatalogLoading compact label="Checking order status…" motionEnabled={motionEnabled} />
        )}
        <Button
          disabled={busy || no.trim().length < 4 || mobile.replace(/\D/g, "").length < 10}
          onClick={check}
          className="h-11"
        >
          {busy ? "Please wait…" : tracked ? "Refresh status" : "Check status"}
        </Button>
        {cartTrack && (
          <div className="space-y-3">
            <p className="font-semibold" data-no-translate>
              {cartTrack.cart_no}
            </p>
            {cartTrack.orders.map((item) => (
              <article key={item.booking_no} className="rounded-lg border p-3 text-sm">
                <strong data-no-translate>{item.product}</strong>
                <p>
                  <span>Size</span> {item.size} · <span data-no-translate>{item.color}</span>
                </p>
                <p>{STATUS_LABEL[item.status] ?? item.status}</p>
                <p>
                  {inr(item.price)} · <span data-no-translate>{item.booking_no}</span>
                </p>
              </article>
            ))}
          </div>
        )}
        {r && (
          <div aria-live="polite" className="space-y-3 rounded-lg border p-4 text-sm">
            <h3>
              {r.status === "packed" && r.fulfillment === "pickup"
                ? "Ready for pickup"
                : r.status === "pending"
                  ? "Payment pending"
                  : r.status === "expired"
                    ? "Reservation expired"
                    : (STATUS_LABEL[r.status] ?? r.status)}
            </h3>
            <p data-no-translate>{r.booking_no}</p>
            <div className="flex justify-between gap-2">
              <div>
                <p className="font-semibold" data-no-translate>
                  {r.product}
                </p>
                <p className="text-muted-foreground">
                  <span>Size</span> {r.size} · <span>{TYPE_LABEL[r.fulfillment]}</span>
                </p>
              </div>
              <p>
                {r.fulfillment === "pickup" ? "Advance" : "Total"} <b>{inr(r.advance)}</b>
              </p>
            </div>
            {r.fulfillment === "pickup" && ["confirmed", "packed"].includes(r.status) && (
              <p className="flex justify-between gap-2">
                Balance at pickup <b>{inr(Math.max(0, Number(r.price) - Number(r.advance)))}</b>
              </p>
            )}
            {closed ? (
              <p className="rounded-md bg-destructive/10 p-2 font-semibold text-destructive">
                {STATUS_LABEL[r.status]}
              </p>
            ) : (
              <ol className="space-y-3">
                {steps.map((s, i) => {
                  const done = i <= idx;
                  const at = when(s);
                  return (
                    <li
                      style={{ animationDelay: i * 90 + "ms" }}
                      key={s}
                      className="flex items-start gap-3"
                    >
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${done ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`}
                      >
                        {done && <Check className="h-3 w-3" />}
                      </span>
                      <span>
                        <span
                          className={`block ${done ? "font-semibold" : "text-muted-foreground"}`}
                        >
                          {s === "packed" && r.fulfillment === "pickup"
                            ? "Ready for pickup"
                            : STATUS_LABEL[s]}
                        </span>
                        {at && (
                          <span className="block text-xs text-muted-foreground">
                            {new Date(at).toLocaleString("en-IN", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
            {r.status === "pending" && (
              <p className="text-xs text-muted-foreground">
                Pay within 30 minutes of reserving. Already paid? Send your screenshot on WhatsApp
                and wait for store verification.
              </p>
            )}
          </div>
        )}
        {r?.status === "expired" && (
          <p>
            Your hold has ended. If you already paid, contact the store with your screenshot before
            paying again.
          </p>
        )}
        {contact && tracked && (
          <a href={contact} target="_blank" rel="noreferrer">
            Contact store ↗
          </a>
        )}
      </DialogContent>
    </Dialog>
  );
}
