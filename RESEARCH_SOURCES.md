# Research inputs and their limits

Design review on 27 December 2026, local time. No Upstox authentication, content archive or third-party publication. See [Phase 1 rights review](DATA_SOURCES.md). API access, permission to keep a copy, and fitness for historical evaluation are three separate decisions.

## Source selection

| Need | Preferred input | How to use it and where to stop |
|---|---|---|
| Company context | [Upstox fundamentals](https://upstox.com/developer/api-documentation/announcements/company-fundamentals-api/) | Request by ISIN. Split profile, ratios, statements, shareholding and actions into separate receipts. Recompute ratios with named denominators where possible. Confirm actual entitlements and missing companies. |
| Earnings and cash | [Income statement](https://upstox.com/developer/api-documentation/get-income-statement/) and [cash flow](https://upstox.com/developer/api-documentation/get-cash-flow/) | Summary and full statements can differ in frequency. Detailed statements are annual even when requesting quarterly income summaries. Preserve provider INR crore units and original precision. Never derive quarterly cash flow from annual values. |
| Company developments | [News API](https://upstox.com/developer/api-documentation/get-news/) | Instrument-key mode covers a rolling seven days, up to 30 keys per request, 100 rows per page and 100 pages. Do not request holdings. Track all pages, deduplicate overlapping batches and flag truncation. Past-week search cannot backfill old events. Treat links as leads. |
| Primary disclosure | User-authorised issuer files or a separately entitled [BSE corporate feed](https://marketdata.bseindia.com/) | Require original publication evidence, issuer, authority and amendment chain. A news article does not establish completeness or filing time. No verified free comprehensive exchange filing archive. No exchange scraping. |
| Indian macro and policy | [RBI RSS](https://rbi.org.in/Scripts/rss.aspx), [SEBI RSS](https://www.sebi.gov.in/rss.html), [PIB RSS](https://www.pib.gov.in/ViewRss.aspx?lang=1&reg=1) | Poll only documented feeds after connector checks. Preserve publisher, time, source identifiers and permitted metadata. Treat omissions as unknown. See individual rights below. |
| CPI and revisions | [MoSPI eSankhyiki](https://esankhyiki.mospi.gov.in/macroindicators?product=cpi&tab=api) | Candidate for series-level data. Verify release vintages, base-year changes and archive terms first. Exclude revised history where earlier vintages are unavailable. |
| Global context | [Upstox global instruments](https://upstox.com/developer/api-documentation/announcements/global-instruments/) | Resolve GIFT NIFTY, US and Asian benchmarks, oil and currency from the global instrument file. Separate venue clocks, currencies, holidays, lag and observation time. Do not map their candles to NSE hours. |
| Institutional flows | [Upstox market information](https://upstox.com/developer/api-documentation/announcements/analytics-apis/) | Use matched NSE cash FII and DII segments. Keep period, revision and release time. A provisional total cannot be assumed available before close. |
| Discovery fallback | [GDELT DOC](https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/amp/) and financial press | Search leads only pending usage review. Publisher rights remain separate. No paywall bypass, bulk article ingestion or systematic copying. |

The [Analytics Token](https://upstox.com/developer/api-documentation/analytics-token/) covers relevant read-only API categories. The [usage policy](https://upstox.com/developer/api-documentation/api-usage-policy/) permits long-term private market data research. It does not establish ownership of linked publisher text or guarantee every dataset. **The overall project data budget remains unknown.** No paid source selected.

## Feed compatibility checks

These are single observations of public feeds. No article bodies were saved. No recurring job was started.

| Feed | Observed locally | Design consequence |
|---|---|---|
| RBI press releases | 10 items, all dated with links, zero GUIDs | Use publisher plus canonical link and separately version permitted content. |
| RBI notifications | 10 items, same field coverage | Reconcile duplicate notices across feeds. Verify timezone and publication precision before using dates. |
| SEBI | Python TLS validation failed. Windows HTTPS returned XML with 30 dated items. | Keep Python connector off until trust works without overrides. A Windows-only success does not validate the application runtime. |
| PIB, tested language and region | HTTP 200, byte-order mark, one item without a pubDate | Reject for time-sensitive research. Confirm region, language, usable date evidence and valid entries before admission. |

[RBI policy](https://rbi.org.in/Scripts/Disclaimer.aspx) describes accurate unchanged reproduction with attribution, excludes third-party content and imposes linking conditions. Use internal identifiers for review and resolve linking permissions before displaying internal RBI URLs. [SEBI policy](https://www.sebi.gov.in/hindi/website-policy.html) calls for permission to reproduce material. Restrict to feed discovery and source references pending permission. [PIB terms](https://www.pib.gov.in/ContentPage.aspx?lang=2&menuid=19&reg=48) permit accurate reproduction of covered material with third-party exclusions. No licence inferred for model training.

## Phase 2 proposed data model

1. **Source grant** stores provider, agreement URL and version, permitted fields, retrieval mode, attribution, retention, local processing, display scope and review deadline. Unreviewed use stays disabled. Check at retrieval and reuse.
2. **Source observation** stores grant ID, request scope without secrets, provider item ID, event time, publication time, first receipt, timezone, precision, payload digest if permitted, correction parent and coverage status. Day-only timestamps cannot qualify for intraday claims.
3. **Entity link** stores issuer, security, venue, interval, match method and reviewer. An issuer can have many securities. Exact dated IDs outrank aliases. Quarantine collisions, subsidiary ambiguity and renamed issuers. An ETF exposure requires dated portfolio weights.
4. **Statement fact** stores issuer, metric, start/end, fiscal year, interval or instant, standalone/consolidated, audit status, actual/estimate, original scale, normalised amount, currency, source and version. Preserve missing versus zero. Reject inconsistent signs, scope, units or overlapping periods. Compare equivalent fiscal quarters. A restatement adds a version available from its own release.
5. **Claim** stores a typed statement, source locator, evidence family, subject, scope, factual status, discovery time, reviewer, conflicts and validity interval. Group syndicated derivatives by original event. Separate reported facts, inferred effects and unknown expectations.
6. **Coverage** records expected and completed sources, universe version, requests, pagination, minimum and maximum publication times, gaps, errors, deadlines and next retry. Empty page after a failure never closes a gap.

## Acceptance exercise

Trace a result, an amendment and two copies of the same news item to a single issuer. Replay immediately before and after the amendment. The first view must preserve the old numbers and dates. Later corrections must not leak into it. A missing filing time blocks historical event testing. A failed connector marks only dependent claims unavailable. A source conflict stays visible until resolved with evidence.
