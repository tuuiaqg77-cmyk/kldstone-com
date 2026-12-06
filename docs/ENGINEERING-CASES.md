# KLD Stone engineering study publishing workflow

Use the existing data-driven case renderer; do not add a separate app. Add an English record to src/data/cases.json and evidence records to src/data/case-evidence.json. Each case must include original workshop footage, explicitly labelled reconstructed geometry and concept renders, with alt text and captions. Images must live under public/cases/<case>/ and be reviewed before publication. Keep private source paths, source clips and source-file provenance outside the public website/repository.

Never turn a visualization into an installed-client claim. Do not publish unverified client identities, dates, dimensions, stone species, tolerances, prices, lead times or production CAD claims. Record source frame timestamps and sha256, and keep the full private evidence manifest in the project working folder. Only use images with known release rights and no unnecessary personal or customer information.

Run npm run validate:cases, TypeScript check and full production build. The case routes are emitted into the static sitemap by scripts/prerender.ts and rendered from the same React application for humans and crawlers. New content is English-only until an actual translation is reviewed.

Run visual desktop/mobile checks, confirm the Article/CollectionPage structured data, internal links, case_quote_click event and selected_products payload, then check invalid route/HTTP statuses. Stage a production-environment artifact with Vercel --skip-domain and verify before promotion. Record the old deployment ID, release commit/tree, and tested artifact manifest. Never force-push or deploy a stale main branch. If GitHub write permissions are missing, keep the source commit and a portable patch, and report the divergence.

Buyer inquiries must carry the case label in selected_products; existing attribution is retained. Test via intercepted or invalid requests only unless a real email test is explicitly approved. Technical checks are not rankings, traffic, AI citation counts or inquiries.
