# Evidence and release gates

## Inputs

| Source | Decision |
| --- | --- |
| [Kite Personal](https://support.zerodha.com/category/trading-and-markets/general-kite/kite-api/articles/kite-connect-api-faqs) | Current account snapshots only. Require a new access decision before enabling any market-data subscription. |
| [Kite historical data](https://kite.trade/docs/connect/v3/historical/) | Offline adapter for fictional daily candle responses with six or seven fields. No network or credential support. |
| [NSE terms](https://www.nseindia.com/static/nse-terms-of-use) | Automated collection is prohibited on the website. Do not scrape or archive it. |
| [SEC EDGAR](https://www.sec.gov/search-filings/edgar-application-programming-interfaces) | Public filing and XBRL APIs exist for SEC filers. Follow [fair access](https://www.sec.gov/about/developer-resources), identify the client and stay within aggregate rate limits. This cannot establish full Indian equity coverage. No automatic import. |
| [GDELT](https://gdeltproject.org/data.html) | News discovery candidate. Access to an index does not establish rights to article text. Confirm the specific feed terms and scope before activation. |
| Exchange disclosures, vendor research and issuer statements | No general automated-use clearance established. Use only personal dated summaries of material permitted for this purpose. Preserve unknowns and keep unsupported sources off. |

## Pipeline

Keep raw provider responses, normalized versions, features and decisions separate. A future authorized import must record rights, stable instrument identity, venue, an independent session calendar, price adjustment basis, content digest, original observation, publication and first receipt times. A correction is a new version. Gate every feature by the decision cutoff. Unknown time, ambiguity, unresolved corporate action or missing window blocks model use. Owner notes are unverified and isolated from this pipeline.

## Offline lab

Run python -B offline_lab.py and python -B -m unittest test_offline_lab. The synthetic fixture uses the first fictional series and a fictional calendar. The parser rejects non-fixture mode, calendar gaps, invalid OHLCV, duplicate dates and unavailable inputs. It never contacts a provider.

The baseline logistic classifier uses 5- and 15-session returns and volume relative to ten observations. It refits its scaling and parameters on expanding past windows only. The decision follows the close, with entry at the next open and exit five sessions later. Training labels end strictly before each test fold. Test windows do not overlap. The lab compares squared probability error with the historical class rate and stresses assumed round-trip costs at 0, 20 and 60 basis points. Drawdown is measured at exits only. The sizing helper uses integer paise, downside allowance, fees, gap reserve, cash, remaining aggregate risk and group capacity. No real thresholds have been approved.

In the initial 21-window fictional test the classifier lost to the simple probability baseline at all three friction levels. At 20 basis points the Brier scores were 0.150 versus 0.127, lower being better. This is a software check, not evidence of real predictive power. Keep disabled. Require point-in-time universe and fundamentals, corporate action checks, sufficient independent samples, an untouched test period, stress tests, forward paper trials, independent risk review and explicit owner approval for each real method. Revalidate after a change or suspension.

## Private inference

Run python -B benchmark_private.py to check the local runtime using only synthetic yes/no prompts. The local GGUF model scored 2/6 exact answers in the initial smoke test. This tiny test cannot establish reasoning quality. Do not use this model for decisions. Edge exposed a WebGPU adapter in the isolated test. [WebLLM](https://webllm.mlc.ai/docs/user/get_started.html) and Ollama were unavailable locally, so neither has an inference score. No new model was downloaded. The response provider uses local rules and browser memory only.
