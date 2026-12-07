# Instagram Sales & Engagement Bot — BHAWANI FOOTWEAR (inside existing SoleStack)

## Current state (inspected)
- TanStack Start app; signed-in screens under `src/routes/_authenticated/*`, menu in `src/lib/modules.ts`, owner guard `src/lib/owner-route.ts`.
- No Supabase Edge Functions; server logic is `createServerFn` in `src/lib/*.functions.ts`. No `src/routes/api/` exists yet.
- `src/start.ts` uses custom `attachAppAuth` (exact public-function allowlist) + CSRF on server functions.
- Source of truth: `products` (brand/article/category/colour/prices/catalog_visible/image_url), `product_variants` (size/stock), `customers` (mobile-keyed), `store_settings`. Public read goes only through `public_catalog` RPC (no cost, no raw stock counts) — the bot will reuse it.
- Roles: `owner` / `staff` via `user_roles`, `has_role` / `is_member`.
- Schema changes are applied as manual reviewed SQL under `docs/sql/...` (project convention); nothing applied without owner approval.

## Guardrails (unchanged behaviour)
- No edits to POS, `create_sale`, stock, billing, coupon, booking, reset/backup functions or existing tables/RLS.
- Bot is read-only on catalogue: never writes stock/price, never creates sales or orders; it links to `/catalog?product=ID&size=SIZE`, and the existing checkout does the rest.
- Never shows exact stock counts or cost (same rule as public catalogue); "available sizes" only.
- Kill switch defaults OFF; test mode defaults ON.

## Phases

### Phase 0 — Owner setup (no code)
Meta Business account, Instagram Professional (Business) account linked to a Facebook Page, Meta developer app (type Business). Self-hosted n8n URL (optional). OpenRouter (or any OpenAI-compatible) key (optional).

### Phase 1 — Database (manual SQL `docs/sql/instagram-bot/01-schema.sql`, additive only)
New tables (all RLS on, owner-only via `has_role(auth.uid(),'owner')`, staff read-only on inbox/leads, no anon grants, `service_role` grants for webhook):
- `ig_settings` (singleton): enabled kill switch, test_mode, test_ig_user_ids[], ig_business_id, page_id, ai_base_url, ai_model, ai_enabled, retention_days, rate limits, token_expires_at, token_status, last_webhook_at. No token stored here.
- `ig_rules`: keyword (PRICE/CATALOG/LINK/SIZE/LOCATION/OFFER/custom), match mode, public_reply template, private_reply template, active, priority, cooldown_minutes.
- `ig_templates`: named DM templates (placeholders like {product}, {price}, {sizes}, {link}).
- `ig_events`: raw webhook ledger — `meta_event_id` UNIQUE (idempotency), kind, payload (minimised), received_at, status (queued/processed/failed/skipped), attempts, next_retry_at, error.
- `ig_contacts` (leads): igsid UNIQUE, username, consent_status, opted_out_at, intent, product_interest (product_id/variant_id refs), lead status (new/engaged/handoff/won/lost), last_inbound_at (24h window), linked_customer_id (nullable, set only via explicit owner action or customer-confirmed mobile), timestamps.
- `ig_messages`: contact_id, direction, mid UNIQUE, text, source (rule/ai/human/fallback), created_at.
- `ig_replied_comments`: comment_id UNIQUE, public_replied, private_replied — prevents duplicate/loop replies.
- `ig_handoffs`: contact_id, reason, assigned_to, status, created_at, resolved_at.
- `ig_audit`: actor, action, details, created_at (settings/rule/token changes, manual sends).
- Function `ig_purge_expired()` for retention (deletes only ig_* rows older than retention_days); scheduled later.
Verification query returns true checks; owner applies manually.

### Phase 2 — Webhook + Meta client (server only)
- `src/routes/api/public/instagram/webhook.ts`: GET = hub.verify_token challenge; POST = verify `X-Hub-Signature-256` HMAC (raw body, timing-safe, `META_APP_SECRET`), insert into `ig_events` (dedupe on unique id), return 200 fast. Never processes unsigned payloads.
- `src/routes/api/public/instagram/process.ts`: cron/n8n-callable worker (managed cron auth), pulls queued events, processes with retry/backoff; works without n8n.
- `src/server/instagram/meta.server.ts`: Graph API calls (reply to comment, private reply, send DM, token debug/refresh), reads `META_PAGE_ACCESS_TOKEN` from env only.
- `src/server/instagram/policy.server.ts`: own-media check, self-message/echo ignore (loop prevention), 24h messaging window, one private reply per comment, per-contact rate limit, opt-out keywords (STOP/UNSUBSCRIBE), kill switch, test mode allowlist.

### Phase 3 — Rules engine + catalogue lookups
- `src/server/instagram/rules.server.ts`: keyword matching → public ack + private reply; deterministic fallback for all intents.
- `src/server/instagram/catalog-lookup.server.ts`: reads via existing `public_catalog` (publishable client) → filter by category/size/budget/colour → in-stock suggestions with name, price, sizes, image, deep link. No product data copied.
- DM rendering: Generic Template cards (image/title/subtitle/URL button) where supported, else text + link.

### Phase 4 — AI assistant (optional, provider-agnostic)
- `src/server/instagram/ai.server.ts`: OpenAI-compatible `/chat/completions` at `ai_base_url` with `AI_API_KEY`; JSON-only output (intent, filters, needs_handoff). Model never writes prices: it only returns filters; reply text is built from real catalogue rows. Timeout/error/invalid JSON → deterministic rules. Low confidence, complaints, refunds, unknown questions → handoff. Lovable AI Gateway also available as no-key option.

### Phase 5 — Admin UI (owner-only)
- `src/routes/_authenticated/instagram.tsx` + menu item "Instagram Bot" in `modules.ts` (ownerOnly).
- Tabs (lazy, like Settings): Status & checklist (connection, token expiry, last webhook, queue backlog), Rules, Templates, Inbox/Handoff (manual reply within 24h, resolve), Leads (status, opt-out, explicit "link to customer" by mobile), Logs/Audit, AI config, Kill switch + test mode.
- `src/lib/instagram.functions.ts`: owner-guarded server fns (requireSupabaseAuth + owner check) — tokens never returned to browser, only status.
- i18n strings added to dictionary (English/Hindi/Hinglish).

### Phase 6 — n8n (optional orchestrator)
- `docs/n8n/instagram-*.json` importable workflows: alerts on handoff/token expiry/failures, daily report, retry trigger, policy-permitted follow-up within 24h only.
- Contract: SoleStack → n8n `POST /webhook/solestack-ig` (HMAC signed with `N8N_SHARED_SECRET`, event types documented); n8n → SoleStack `POST /api/public/instagram/n8n` (HMAC verified, limited actions: process-queue, report). n8n never holds Meta token or reads DB directly.
- `docs/instagram-bot.md`: setup, contracts, App Review notes.

### Phase 7 — Retention & monitoring
Managed schedule: queue worker (every few minutes), token health check daily, `ig_purge_expired` daily.

## Meta permissions / App Review
- Instagram API with Facebook Login: `instagram_basic`, `instagram_manage_comments`, `instagram_manage_messages`, `pages_show_list`, `pages_manage_metadata`, `pages_read_engagement`, `business_management` (if needed).
- Webhook subscriptions: `comments`, `messages`, `messaging_postbacks`.
- Advanced Access requires App Review + Business Verification, screencast and privacy policy URL; before approval only app-role testers work (fits test mode).
- Limits: DMs only within 24h of user message (human-agent tag 7 days only for real human replies); one private reply per comment within 7 days; no unsolicited DMs; rate limits apply. No likes/follows/scraping.

## Owner must provide
- Secrets (Project Settings → Secrets): `META_APP_SECRET`, `META_VERIFY_TOKEN` (generated), `META_PAGE_ACCESS_TOKEN` (long-lived), `IG_BUSINESS_ACCOUNT_ID`, optional `AI_API_KEY`, `N8N_WEBHOOK_URL`, `N8N_SHARED_SECRET`.
- Run manual SQL and report verification results; set webhook URL in Meta dashboard; privacy policy page (can add `/privacy` route); App Review submission.

## Testing
- Unit tests (vitest): signature verify, dedupe, keyword matcher, opt-out, 24h window, loop prevention, catalogue filter never returns sold-out/invented prices, AI fallback on bad JSON.
- Local webhook replay with signed sample payloads; test mode with tester IG accounts only.
- RLS checks: staff/anon cannot read settings/audit; no token in any browser response.
- Regression: POS, catalogue, bookings untouched (diff limited to new files + modules.ts + i18n).

## Technical file list
New: `docs/sql/instagram-bot/01-schema.sql`, `src/routes/api/public/instagram/{webhook,process,n8n}.ts`, `src/server/instagram/{meta,policy,rules,catalog-lookup,ai,queue}.server.ts`, `src/lib/instagram.functions.ts`, `src/routes/_authenticated/instagram.tsx`, `src/components/instagram/*`, `docs/n8n/*.json`, `docs/instagram-bot.md`, tests.
Changed: `src/lib/modules.ts` (menu item), `src/lib/i18n-dict.ts` (strings), `AGENTS.md` (one rule).
