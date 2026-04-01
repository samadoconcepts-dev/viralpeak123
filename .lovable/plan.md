
Goal

Stabilize provider order processing, make payment/refund/routing issues visible to admins, and replace fake dashboard activity with real empty/default states for new users.

What I found

- `smm-public-api` still calls `smm-order-route` with `Authorization: Bearer ${serviceKey}`. The target function currently treats `place_order` as user-authenticated only, so API-created orders can fail authorization internally.
- `smm-public-api` returns a “processing” response even when routing did not actually succeed. That can make orders appear active while no provider accepted them.
- The 5-minute provider sync was not fully set up. I found only the extension migration (`pg_cron`, `pg_net`) and no actual scheduled `cron.schedule(...)` job.
- Status sync only pushes some terminal states back to `orders`; it does not fully normalize failed/cancelled outcomes or expose routing failure reasons clearly.
- The main dashboard and analytics still use random/mock data, so brand-new users see fabricated order activity, insights, and spend charts.
- The admin panel has providers/API pages, but no dedicated refunds/audit page and no admin-side live payment notification UI.

Implementation plan

1. Fix provider/API order flow so orders stop getting stuck
- Update the backend-to-backend routing path so `smm-public-api` can call `smm-order-route` using a proper internal-auth branch instead of pretending to be a signed-in user.
- Tighten response handling in both `smm-public-api` and `wallet-operations`:
  - only mark an order as `processing` when the provider returns a real external order id
  - treat non-2xx responses or `{ routed: false }` as failures
  - never leave an order as “pending/processing” if routing already failed
- Improve `smm-order-route` status propagation so parent `orders` are updated for `failed`, `cancelled`, `partial`, and `completed` outcomes, not just the happy path.
- Preserve/display the latest provider failure reason from `provider_orders.error_message` / `api_logs.error` so the failure is explainable from the admin side.
- Add mapping/diagnostic visibility in admin pages so invalid provider service IDs or provider-side rejections are easier to spot.

2. Create the missing 5-minute sync job
- Add the actual scheduled backend job that calls `smm-order-route` with `action: "sync_orders"` every 5 minutes.
- Use the existing cron-auth pattern already expected by the function (`Authorization: Bearer <anon key>` plus `x-cron-source: provider-status-sync`).
- Keep the current manual “Sync Orders” button, but make the background job the default protection against stale provider statuses.

3. Add admin payment notifications inside the admin panel
- Extend the admin header (`AdminLayout`) with a notification bell/dropdown for finance and routing events.
- Feed it from existing backend tables instead of inventing fake client-only data:
  - `transactions` for deposits, withdrawal requests, refunds
  - `provider_orders` for failed/processing/completed provider attempts
  - `api_logs` for provider/API failures when useful
- Use realtime for `transactions` and add realtime publication for `provider_orders` so the admin panel updates live while open.
- Show the most important events first:
  - completed deposit
  - withdrawal submitted
  - wallet refund created
  - provider routing failed
  - provider status completed/cancelled

4. Add a dedicated Admin Refunds/Audit page
- Create a new admin page (for example `/admin/audit`) and add it to the admin sidebar.
- Build it from current tables so admins can quickly see:
  - wallet refunds (`transactions.method = wallet_refund` or refund-like deposits)
  - failed provider attempts (`provider_orders.status = failed`)
  - routing/API errors (`api_logs.error` or 4xx/5xx responses)
  - payment events (Paystack deposit success/pending/failed, withdrawals)
- Include filters such as:
  - All
  - Payments
  - Refunds
  - Provider Errors
  - Failed Orders
- Show useful links/IDs together: order id, provider, external order id, amount, timestamp, error message.

5. Reset dashboard views to real default/empty states for new users
- Replace `mockChartData`, `growthData`, and hardcoded insight cards with real derived data from orders/transactions.
- Build zero-filled date buckets for the last 7–14 days so charts stay stable even when there is no data.
- On the main dashboard:
  - fix “Spent Today” so it is truly today’s spend, not a sum of whatever was loaded
  - show onboarding/empty-state insight cards when the user has no orders yet
  - keep wallet balance real
- On analytics pages, show proper “No data yet” states instead of random charts and fake percentages for new accounts.

Technical details

Files likely involved
- `supabase/functions/smm-public-api/index.ts`
- `supabase/functions/smm-order-route/index.ts`
- `supabase/functions/wallet-operations/index.ts`
- `src/components/admin/AdminLayout.tsx`
- `src/components/admin/AdminSidebar.tsx`
- `src/App.tsx`
- `src/pages/admin/AdminApiDashboard.tsx`
- new admin audit page/component(s)
- `src/pages/Dashboard.tsx`
- `src/pages/DashboardAnalytics.tsx`

Backend/data changes
- Add realtime publication for `provider_orders`
- Create the missing scheduled sync job directly in backend scheduling config (project-specific URL/key), not as a generic shared migration
- Reuse existing tables (`transactions`, `provider_orders`, `api_logs`, `orders`) unless a small extra helper field is clearly needed

Expected result after implementation
- Orders will only move to processing when a provider actually accepts them
- Failed provider attempts will stop silently lingering
- Admins will see deposit/refund/routing events in-panel
- There will be a single admin page for refunds, failed orders, and provider errors
- New users will see clean default dashboards instead of fake activity

Validation checklist
- API order via `/v1/order` routes successfully to a provider and gets an external order id
- Failed routing produces a clear admin-visible reason and correct final order state
- The 5-minute sync job updates provider and parent order statuses without manual intervention
- Admin panel bell shows new deposit/refund/routing events live
- Audit page lists payments, refunds, and provider failures correctly
- A brand-new user sees zero/empty dashboard charts and default insight states, not random data
