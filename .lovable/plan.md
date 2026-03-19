

# Rename Site from "BuzzPanel" to "ViralPeak"

## Summary
Global find-and-replace of "BuzzPanel" → "ViralPeak" and "buzzpanel" → "viralpeak" across all 15 files plus `index.html`.

## Files to Update

| File | Changes |
|------|---------|
| `index.html` | Already says "ViralPeak" in title/og:title — no change needed |
| `src/components/Navbar.tsx` | Brand name in logo |
| `src/components/Footer.tsx` | Logo text + copyright line |
| `src/components/CTASection.tsx` | Trust copy |
| `src/components/admin/AdminSidebar.tsx` | Admin sidebar brand |
| `src/components/dashboard/DashboardSidebar.tsx` | Dashboard sidebar brand |
| `src/pages/About.tsx` | Heading + body copy |
| `src/pages/ApiDocs.tsx` | Base URL (`api.viralpeak.com`), integration copy |
| `src/pages/Auth.tsx` | Any brand references |
| `src/pages/Contact.tsx` | Support email (`support@viralpeak.com`) |
| `src/pages/DashboardApiPage.tsx` | cURL example URL |
| `src/pages/HelpFaq.tsx` | FAQ answers (wallet, safety, child panel) |
| `src/pages/Pricing.tsx` | FAQ answer about child panel |
| `src/pages/ResetPassword.tsx` | Logo text |
| `src/pages/admin/AdminSettings.tsx` | Default config values (site_name, footer_text, meta_title, meta_description) |

## Approach
Straightforward text replacement: `BuzzPanel` → `ViralPeak`, `buzzpanel.com` → `viralpeak.com`. No logic or structural changes needed.

