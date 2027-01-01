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

Only an owner request resolves the NSE symbol and reads up to 365 calendar days of completed prior daily candles. No tick storage, automatic orders or continuous background worker. API credentials stay server-side. No approval workflow can promote a research question into a live strategy in this edition.
