# Private markets edition

Reviewed 1 January 2027. The production build is npm run build:live. Keep the research simulator separate. The public JavaScript contains the dated public observations and editorial text. Only the signed-in owner can retrieve account data. Local CSV files stay in page memory. Switching devices does not transfer the encrypted journal.

## Source register

- [Kite terms](https://kite.trade/terms/) and [portfolio fields](https://kite.trade/docs/connect/v3/portfolio/). Personal read-only analysis. Never publish prices, send them to external models or include broker responses in public build artifacts. Portfolio retrieval time is not a tick timestamp.
- [ECB reuse policy](https://www.ecb.europa.eu/stats/ecb_statistics/governance_and_quality_framework/html/usage_policy.en.html). Source: ECB statistics. [Reference rates](https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml) retained as INR and USD per EUR. Cross rates and changes are independent calculations for research only.
- [EIA reuse](https://www.eia.gov/about/copyrights_reuse.php). Source: US Energy Information Administration, [weekly commercial crude stocks](https://www.eia.gov/dnav/pet/hist/LeafHandler.ashx?n=PET&s=WCESTUS1&f=W). The archived release is 30 December 2026. Excludes the strategic reserve. No third-party spot quotes.
- Public feeds refresh on request with a 30 minute warm-instance cache. If unavailable or older, retain the last usable series. The bundled observations also anchor the December CPI event study. Preserve this window when updating the archive.
- Manually reviewed event dates, company context and poll facts link to their individual sources in web/Markets.tsx. Check dates and revisions before each update. No copied articles or news feed. Review the calendar before March 2027.
- [NSE terms](https://www.nseindia.com/static/nse-terms-of-use) restrict automated collection. No automated exchange website downloads. BSE, MCX, commercial news, screeners, broker redistribution and third-party commodity series are excluded pending specific permission. Only use local files licensed for the analysis.

## Optional history

[Check subscription and current charges](https://support.zerodha.com/category/trading-and-markets/general-kite/kite-api/articles/what-are-the-charges-for-kite-apis) for the linked app. Keep the existing production callback https://egg0503.vercel.app/kite/callback. After activation set KITE_HISTORY to 1 in production and redeploy. Sign in again. Verify a liquid NSE symbol against the Kite daily chart for the prior completed session including date, open, close and volume. Confirm holidays and corporate actions before interpreting extremes. Remove the flag and redeploy to disable access.

Only an owner request resolves the NSE symbol and reads up to 420 calendar days of completed prior daily candles. No tick storage, automatic orders or continuous background worker. API credentials stay server-side. No approval workflow can promote a research question into a live strategy in this edition.

## Private research release · 2 January 2027

Runtime availability is shown in Newsroom → Coverage. The production build is npm run build:live. Use node --experimental-strip-types --test *.test.mjs and python -B check_private.py for regression checks. Set CHECK_NEWS=1 for optional live RSS checks in the isolated test browser.

- Markets opens with portfolio review flags and source counts. Exports are static calendar files. Check revisions manually.
- Newsroom uses authenticated on-demand RSS reading. The server requests fixed feeds with a 15-minute warm-instance cache, no redirects, no arbitrary URLs and no watchlist forwarding. Only supplied publications have times. There is no durable news archive. Check date precision and verify the issuer at source. RBI returned HTML or redirected during local checks. The Infosys feed contained historical items. Mint, Pulse and Business Standard remain external reading links. No new account-based news services are enabled.
- Research works with owner-supplied, licensed, single-security daily files. Use date,open,high,low,close,volume in ascending ISO date order or the older four-column format. Exclude today, zero-volume rows, adjustments you cannot reconcile and unsupported calendars. No automatic symbol mapping from files. The basket is local to the open tab. The comparison is descriptive and limited to owner files. It cannot approve any method. The issuer worksheet requires owner-entered filing figures.
- Portfolio → Ask uses local rules, current private context and dated permitted keyword matches. No hosted model, automatic trade recommendations, order entry or background alerts. New Notebook cases, watchlists and reviews remain browser-specific. Merging backups is explicit and rejects conflicting IDs.
- The checked-in Vercel region is bom1. This does not guarantee geographic confinement of the whole platform. Verify actual deployment routing before broadening private market-data use.

### Before rotating a broker key

1. Keep current Kite credentials in place. In each used browser open Notebook → Backup & recovery, download a passphrase-protected recovery file, then verify that exact file against the open journal. Retain the file and passphrase separately. Avoid entering API credentials as a passphrase.
2. Configure GOLDEN_EGG_JOURNAL_SECRET as an independent, securely generated, stable production secret of at least 32 random bytes, encoded as text. Keep a protected recovery copy. Deploy with unchanged Kite credentials. Never commit credentials. This optional setting is not created by a code deployment.
3. On every browser with records, sign in and confirm the independent-key label, matching counts and the saved entries after reload. The v1 encrypted record is preserved as a local rollback copy when successfully migrating to v2. If a migration fails, stop and retain all copies. Keep the previous credential until complete. Do not roll back to v1-only software after migrating.
4. Switch Kite credentials only after recovery is confirmed, then enable KITE_HISTORY and verify a sample date, opening price, high, low, close and volume against Kite. An unreadable journal is never silently reset. A verified backup can be imported into an empty profile by choosing Check recovery file and then Merge verified entries. Keep the original browser data intact.

### Before paying for the 31-day experiment

- Notebook shows the count of entries on the current browser. A browser without any records needs no recovery export. A locked or failed journal is not an empty one. Complete the independent key migration above before replacing the broker secret.
- Research → NSE watchlist previews at most 40 distinct NSE names, taking notebook symbols first and then positive NSE holdings. After activation the two manual actions retrieve one batched quote snapshot or add missing histories. Existing studies remain unchanged. Run one device at a time. No streaming, order entry, scheduled jobs, market-wide data capture or automatic renewal actions.
- Complete one small symbol check before running a basket. Use an active NSE security plus another in the same sector and a different comparator, verify the date and OHLCV, compare corporate action history, then exercise cancel, retry and unavailable names. History excludes the current Indian day. Do not use this as an exchange calendar.
- After activation and migration, record the actual subscription start in Notebook. Freeze the starting list before evaluating. Log decisions and contrary evidence before outcomes. Review saved minutes, genuinely new information, missing data and failures using the same browser. Record zero-value days as well. The date counter does not start, verify, renew or cancel a subscription. The actual provider expiry controls billing.

### Replacement login without losing the original journal

If Zerodha rejects the old app, leave KITE_API_SECRET and KITE_USER_ID intact. Set the replacement Personal app credentials as KITE_LOGIN_KEY and KITE_LOGIN_SECRET together in production. These settings override the sign-in pair only. A partial pair disables sign-in. Keep KITE_HISTORY off. Existing sessions must reauthenticate. Never copy credentials into chat. First check the loaded journal in Notebook and verify backups per browser. After deploying the independent journal setting, keep it stable and verify records on each device. Change only the KITE_LOGIN pair for paid activation. Leave the old secret available for unmigrated v1 journals. The same owner must authenticate throughout.
