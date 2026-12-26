# Phase 1 provider review

Scope is a single Indian user's private research on NSE and BSE cash listings, ETFs, indices, exchange sessions and corporate actions. Findings reflect published provider terms reviewed during this build. They are conditional on the account and agreement actually used. Pricing, data quality and permission are separate checks. No claim of exhaustive global coverage or legal clearance.

## Recommended route

[Upstox API usage policy](https://upstox.com/developer/api-documentation/api-usage-policy/) expressly allows account holders to retrieve market data, retain raw and normalised data locally long term and privately backtest, research and paper trade. It says no separate exchange licence is required for that private use. No sharing, resale, public dashboards or third-party access. Keep payloads off OneDrive, Git, external models and logs. Recheck before changing use or deploying remotely.

[Analytics Token](https://upstox.com/developer/api-documentation/analytics-token/) is a free, read-only, one-year credential with market data access. Account costs and individual eligibility are separate. [Standard limits](https://upstox.com/developer/api-documentation/rate-limiting/) include 50/s, 500/min and 2,000/30 min per user per API. Use a single sequential pilot, no parallel jobs. Stop on rate errors. No credentials in chat.

| Input | Coverage and constraints |
|---|---|
| [JSON instruments](https://upstox.com/developer/api-documentation/instruments/) | Beginning-of-day files by exchange. Retain provider keys and ISIN with the receipt. Current membership cannot reconstruct a historical universe. Exchange tokens may be reused. |
| [Historical V3](https://upstox.com/developer/api-documentation/v3/get-historical-candle-data/) | Daily requests span up to a decade, documented availability starting in 2000. Individual coverage, adjustments, delistings and revisions need direct testing. Candle timestamps mark starts. |
| [Timings](https://upstox.com/developer/api-documentation/get-market-timings/) and [holidays](https://upstox.com/developer/api-documentation/get-market-holidays/) | Cross-check exchange and date. Preserve exceptional sessions. Unknown days cannot be inferred from weekdays. |
| [Corporate actions](https://upstox.com/developer/api-documentation/get-corporate-actions/) | ISIN events include dates, ratios and amounts. Stage for review. Verify adjustment basis against known actions before constructing adjusted returns. |

[Company profiles](https://upstox.com/developer/api-documentation/get-company-profile/) expose current sector by ISIN. The optional profile query preserves that receipt separately. No source for historical sector membership has been validated.

## Alternatives screened

| Candidate | Finding and disposition |
|---|---|
| [NSE](https://www.nseindia.com/static/nse-terms-of-use) and [Nifty Indices](https://niftyindices.com/terms-of-use) | NSE website terms prohibit systematic collection. Nifty Indices requires written permission for automation. Exclude website scraping and wrappers including unofficial exchange clients. |
| [BSE](https://marketdata.bseindia.com/) | Official feeds have agreements and plans. A trial or a visible bhavcopy does not establish continuing automation and replay rights. |
| [Angel One SmartAPI](https://smartapi.angelone.in/faq), [FYERS](https://support.fyers.in/portal/en/kb/articles/does-fyers-charge-any-subscription-fees-for-trading-api), [ICICI Breeze](https://www.icicidirect.com/faqs/fno/what-is-the-cost-or-fees-for-using-breeze-api) | Free client API options. Potential fallbacks. Equivalent long-term private storage and replay rights not established in reviewed pages. Obtain confirmation before enabling. |
| [Zerodha](https://support.zerodha.com/category/trading-and-markets/general-kite/kite-api/articles/what-are-the-charges-for-kite-apis), [Dhan](https://blog.dhan.co/support/platforms/dhanhq-api/what-are-the-available-api-subscription-plans-and-how-can-i-subscribe-to-them/), [Groww](https://groww.in/trade-api) | Historical market data excluded from free Kite tier or requires paid data plans. No trade-linked fee waivers assumed. |
| [Twelve Data](https://twelvedata.com/exchanges/XNSE?group=core), [Alpha Vantage](https://www.alphavantage.co/support/) | NSE core access starts with Grow. Alpha Vantage free daily quota of 25 calls is too small for broad daily screening. Required Indian coverage and archive licence unconfirmed. |
| [Yahoo Finance](https://legal.yahoo.com/us/en/yahoo/terms/otos/index.html), yfinance, [Kaggle](https://www.kaggle.com/scgupta/dataset-nifty50/activity), GitHub mirrors | No verified chain of rights for continuous collection and historical replay. A library licence alone cannot establish upstream data rights. |
| [Open Government Data India](https://data.gov.in/search?title=market) | No complete daily listed equity dataset with verified rights identified in this search. A government site alone does not license exchange data. |

## Release checks

Confirm active account terms, fetch one completed day, inspect rejected rows and compare a sample to independent authorised records. Include dual listings, an ETF, a sector index, an exceptional session and a split. Measure missingness, delays and revisions. Verify historical sector membership and symbol changes separately. No automatic provider substitution. No actionable use from staged records.
