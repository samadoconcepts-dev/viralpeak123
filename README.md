# ViralPeak

ViralPeak is a React and TypeScript web app built with Vite. Supabase provides authentication, the database, and Edge Functions for payments, wallet operations, provider orders, and support tickets.

## Local development

Requirements: Node.js and npm.

1. Install dependencies with `npm ci`.
2. Create `.env.local` in the project root:

   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
   ```

   The publishable key is intended for browser use. Never put a Supabase service role key or payment/provider secret in a `VITE_` variable.

3. Start the development server with `npm run dev`.

## Build and checks

- `npm run build` generates the sitemap, type-checks the app, and creates the production site in `dist/`.
- `npm run lint` runs ESLint.
- `npm test` runs the Vitest suite.

## Supabase deployment

The linked Supabase project is `fjapeshchgyqmhzpcmlj`. Before releasing:

1. Review and apply the SQL migrations in `supabase/migrations/` with the Supabase CLI.
2. Deploy the Edge Functions in `supabase/functions/`.
3. Set the provider secrets used by enabled features in Supabase Edge Function secrets. These include `PAYSTACK_SECRET_KEY`, `NOWPAYMENTS_API_KEY`, `NOWPAYMENTS_IPN_SECRET`, `OTPGET_API_KEY`, `ESIM_ACCESS_CODE`, `ESIM_ACCESS_SECRET`, and `LOVABLE_API_KEY` (AI recommendations). Support email uses Truehost SMTP secrets: `TRUEHOST_SMTP_HOST`, `TRUEHOST_SMTP_USER`, and `TRUEHOST_SMTP_PASSWORD`; the function connects over SSL on port 465. Never commit secret values.
4. Configure the Paystack and NOWPayments webhook URLs to point to their deployed Edge Functions. Their function configuration disables gateway JWT verification because the handlers validate provider signatures and authenticate user requests themselves.
5. Set the frontend build variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the hosting provider.
6. Configure the host to serve `index.html` for app routes such as `/dashboard` and `/admin`, and add the production site URL to the Supabase Auth redirect allowlist.
7. Verify signup, login, password reset, admin access, support tickets, wallet deposits, and order purchase flows using provider test environments before enabling live payments.

The static production output is the `dist/` directory. Deploy that directory to a static host with HTTPS and SPA route fallback enabled.
