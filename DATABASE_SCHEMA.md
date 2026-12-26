# Phase 1 storage

[Executable PostgreSQL DDL](phase1.sql) is applied on local startup. This schema stages source observations. The full decision platform remains a design.

| Relation | Grain and role |
|---|---|
| receipt | Provider, request scope and SHA-256 digest identify an exact body. Preserve the first local receipt timestamp. Equal bodies may be referenced by later reviews. |
| listing | Master receipt and provider key. Keep venue, ISIN, symbol, provider type and original attributes. A new beginning-of-day file creates another snapshot. |
| issue | Master receipt, zero-based source row and exclusion reason. |
| session | One timing response and exchange, with opening and closing instants. Multiple sessions are currently blocked. |
| actions | Action response, ISIN and ordinal. The raw receipt preserves provider precision. |
| daily | Price response, key, master and timing receipt. Day, provider OHLC and volume. The legacy actions_receipt is the first associated event snapshot only. |
| review | One import of one key and interval. References the specific price, master, corporate action and optional profile receipts. Use this relation for action revisions. |
| review_day | One calendar date per review. Includes both holiday and timing receipt IDs, calendar state and whether a price was present. |
| observations | Read view anchored on review and date. Left join keeps missing dates visible. |
| supplement | Review and source kind. Stages income receipt references and quarterly values or limited news metadata. Neither is historical publication proof. |

Replaying input reuses identical source bodies and bars. Reviews retain each successful evaluation. An exception rolls back the batch. An explicitly incomplete result retains flags and blocks complete replay. A failed request has no committed receipt in this pilot. Review IDs can have gaps.

The local bootstrap creates tables as the isolated cluster administrator. Import transactions assume a role limited to select, insert and sequence use. The application is still a locally trusted process. This arrangement is not a security boundary against a malicious local administrator. No remote exposure or live orders.
