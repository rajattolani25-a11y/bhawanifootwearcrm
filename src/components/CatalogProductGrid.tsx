import { ProductBadge } from "./ProductBadge";
import { memo, useState } from "react";
import { CatalogLoading } from "./CatalogLoading";
import { ArrowRight, ShoppingBag } from "lucide-react";
import type { CatalogProduct } from "@/lib/catalog.functions";
import { inr } from "@/lib/modules";
import styles from "@/routes/catalog.module.css";
import { warmProductPhotos } from "@/lib/catalog-photo-intent";

export const CatalogProductGrid = memo(function CatalogProductGrid({
  products,
  onOpen,
  prioritizeFirst = true,
  motionEnabled = true,
}: {
  products: CatalogProduct[];
  onOpen: (product: CatalogProduct) => void;
  prioritizeFirst?: boolean;
  motionEnabled?: boolean;
}) {
  return (
    <div className={styles["productGrid"]}>
      {products.map((product, index) => (
        <CatalogProductCard
          key={product.id}
          product={product}
          onOpen={onOpen}
          motionEnabled={motionEnabled}
          priority={prioritizeFirst && index < 2}
        />
      ))}
    </div>
  );
});

const CatalogProductCard = memo(function CatalogProductCard({
  product: p,
  onOpen,
  priority,
  motionEnabled,
}: {
  product: CatalogProduct;
  onOpen: (product: CatalogProduct) => void;
  priority: boolean;
  motionEnabled: boolean;
}) {
  const [photo, setPhoto] = useState<{ url: string; failed: boolean }>();
  const failed = photo?.url === p.image && photo?.failed;
  const loading = !!p.image && photo?.url !== p.image;
  const off = p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
  const available = p.sizes.filter((size) => size.available);
  const soldOut = available.length === 0;
  return (
    <button
      onClick={() => onOpen(p)}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") warmProductPhotos(p.id, p.image);
      }}
      onPointerDown={() => warmProductPhotos(p.id, p.image)}
      onFocus={() => warmProductPhotos(p.id, p.image)}
      className={styles["productCard"]}
      aria-label={`${p.brand} ${p.article}`}
    >
      <div className={styles["productImage"]}>
        {p.image && !failed ? (
          <img
            src={p.image}
            alt={`${p.brand} ${p.article}`}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "low"}
            decoding="async"
            ref={(element) => {
              if (element?.complete && photo?.url !== p.image) {
                setPhoto({ url: (element.getAttribute("src") ?? element.src), failed: !element.naturalWidth });
              }
            }}
            onLoad={(event) => setPhoto({ url: event.currentTarget.getAttribute("src") ?? event.currentTarget.src, failed: false })}
            onError={(event) => setPhoto({ url: event.currentTarget.getAttribute("src") ?? event.currentTarget.src, failed: true })}
            width="500"
            height="500"
          />
        ) : (
          <div className={styles["imageFallback"]}>
            <ShoppingBag aria-hidden="true" />
            <span data-no-translate>{p.brand}</span>
          </div>
        )}
        {loading && <div className={styles["photoLoading"]}><CatalogLoading compact label="Loading photo…" motionEnabled={motionEnabled} /></div>}
        {soldOut && <span className={styles["soldOutRibbon"]}>Sold out</span>}
        {!soldOut && off > 0 && (
          <span className={styles["discount"]}>
            {off}% <span>OFF</span>
          </span>
        )}
        {!soldOut && p.few_left && <span className={styles["limited"]}>Few sizes left</span>}
      </div>
      <div className={styles["productInfo"]}>
        {!soldOut && p.badge && <ProductBadge value={p.badge} motion={motionEnabled} />}
        <p className={styles["brand"]} data-no-translate>
          {p.brand}
        </p>
        <h3 data-no-translate>{p.article}</h3>
        {p.color && (
          <p className="mt-1 text-xs text-muted-foreground" data-no-translate>
            {p.color}
          </p>
        )}
        <p className={styles["price"]}>
          <strong>{inr(p.price)}</strong>
          {off > 0 && <del>{inr(p.mrp)}</del>}
        </p>
        <div className={styles["sizeSummary"]}>
          <span>Sizes</span>
          <span className={styles["sizeChips"]} data-no-translate>
            {available.length
              ? available.map((size) => <span key={size.id}>{size.size}</span>)
              : "—"}
          </span>
        </div>
        <span className={`${styles["cardAction"]} ${soldOut ? styles["soldOutAction"] : ""}`}>
          <span>{soldOut ? "Request this pair" : "Choose size"}</span>
          <ArrowRight aria-hidden="true" />
        </span>
      </div>
    </button>
  );
});
