# Data sources

[Kite Personal](PHASE1.md) is the only active provider. All alternatives below are inactive.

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
