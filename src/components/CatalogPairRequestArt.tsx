import styles from "@/routes/catalog.module.css";

/** Lightweight vector artwork; the catalogue does not download a video or photo for this section. */
export function CatalogPairRequestArt({ shopName }: { shopName: string }) {
  return <svg className={styles["pairRequestScene"]} viewBox="0 0 520 390" role="img" aria-label="An illuminated shoe outline rising from an open footwear box">
    <defs>
      <linearGradient id="pair-box" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#153550"/><stop offset="1" stopColor="#0a1c30"/></linearGradient>
      <linearGradient id="pair-gold" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#fff1c7"/><stop offset=".5" stopColor="#eeb468"/><stop offset="1" stopColor="#d77936"/></linearGradient>
      <radialGradient id="pair-light"><stop stopColor="#ffdf96" stopOpacity=".85"/><stop offset="1" stopColor="#ffcf75" stopOpacity="0"/></radialGradient>
      <filter id="pair-shadow"><feGaussianBlur stdDeviation="13"/></filter>
    </defs>
    <ellipse cx="267" cy="355" rx="203" ry="21" fill="#152438" opacity=".24" filter="url(#pair-shadow)"/>
    <ellipse className={styles["pairRequestLight"]} cx="263" cy="176" rx="184" ry="146" fill="url(#pair-light)"/>
    <g className={styles["pairRequestTrail"]} fill="none" stroke="#c47a44" strokeWidth="3" strokeLinecap="round" opacity=".65">
      <path d="M7 338c66-52 109-48 148-18M40 365c43-30 72-29 101-18" strokeDasharray="5 11"/>
      <path d="m64 317 19-10 13 5-19 10zM95 299l18-8 13 5-18 8zM111 347l18-7 14 5-18 7z" fill="#d4a377" stroke="none"/>
    </g>
    <g className={styles["pairRequestLidSvg"]}>
      <path d="M91 180 350 123 479 174 221 232Z" fill="#aa482d" stroke="#462432" strokeWidth="5" strokeLinejoin="round"/>
      <path d="M91 180 72 204 216 257 221 232Z" fill="#d16b3b" stroke="#462432" strokeWidth="4" strokeLinejoin="round"/>
      <path d="M221 232 479 174 465 197 216 257Z" fill="#6f3040" stroke="#462432" strokeWidth="4" strokeLinejoin="round"/>
      <path d="m147 178 202-44M196 194l213-43M250 207l198-43" stroke="#edb270" strokeWidth="2" opacity=".5"/>
    </g>
    <g className={styles["pairRequestSparkles"]} fill="url(#pair-gold)">
      <path d="m155 123 5-15 5 15 15 5-15 5-5 15-5-15-15-5z"/>
      <path d="m387 82 4-12 4 12 12 4-12 4-4 12-4-12-12-4z"/>
      <circle cx="214" cy="68" r="3"/><circle cx="351" cy="48" r="4"/><circle cx="430" cy="125" r="2"/>
    </g>
    <g className={styles["pairRequestFloatingShoe"]} fill="none" stroke="url(#pair-gold)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M126 168c30-3 45-28 61-50 10-13 19-16 31-8l32 23c11 8 24 12 38 12h32c14 0 25 5 35 16l18 20c9 10 18 12 35 13 14 1 24 8 24 18 0 11-13 18-31 18H178c-32 0-64-11-64-30 0-11 5-25 12-32Z"/>
      <path d="m220 127 26 20m-11-30 28 21m-11-29 26 20M126 194c38 23 211 24 295 13" strokeWidth="3"/>
      <path d="M166 123c10 7 16 16 18 27" strokeWidth="3"/>
    </g>
    <g className={styles["pairRequestBoxSvg"]}>
      <path d="m92 216 128 46 249-59-120-48Z" fill="#f7c57c" stroke="#59283a" strokeWidth="4" strokeLinejoin="round"/>
      <path d="m92 216 128 46v105L92 318Z" fill="#bf5835" stroke="#48253a" strokeWidth="5" strokeLinejoin="round"/>
      <path d="m220 262 249-59v108l-249 56Z" fill="url(#pair-box)" stroke="#48253a" strokeWidth="5" strokeLinejoin="round"/>
      <path d="m220 262 249-59" stroke="#ffd48f" strokeWidth="4"/>
      <path d="m246 285 195-45M246 299l195-45" stroke="#ca955d" strokeWidth="1.5" opacity=".55"/>
      <text x="346" y="318" fill="#f6d3a2" fontSize="18" fontWeight="700" fontFamily="Georgia, serif" textAnchor="middle" textLength="170" lengthAdjust="spacingAndGlyphs">{shopName}</text>
    </g>
  </svg>;
}
