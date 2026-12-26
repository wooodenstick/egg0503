# Observation semantics

- All instants use timezone-aware values. Session dates refer to Asia/Kolkata. The daily timestamp denotes a candle start. Completed bars require receipt at or after the verified closing instant.
- Provider key identifies a listing within a master. The same ISIN can have different venues. Symbol changes, symbol reuse and multiple contemporary matches require review. ISIN syntax and checksum do not establish instrument suitability.
- OHLC is preserved in provider units as exact decimal values. Volume is a nonnegative integer. A zero-volume index may be valid. A zero-volume security needs review. Raw adjustment basis remains unknown.
- Current company sector is an optional provider classification tied to its profile receipt. It does not reconstruct historical membership. A sector benchmark is a distinct index key.
- The calendar can be open, special, closed or unknown. A trading holiday explicitly naming the venue can establish closure. Absence of timings alone gives unknown. Contradictory sessions and multiple slots stop the job.
- Missing bars and unknown calendar dates are never filled. Disjoint daily ranges are gap warnings, not proof of bad data. The independent comparison helper requires aligned units, instrument, exchange and adjustment basis.
- A corporate action on a covered date requires review even if the ratio parses. Exact share-count conversion requires separately confirmed old and new quantities and verified unadjusted input. Never infer split direction from a provider string. Dividend reinvestment, rights, mergers and total-return adjustments are unsupported.
- Recorded time is when the application assembled the review. A replay cutoff excludes later reviews. An older price downloaded today cannot establish what was known on its original session date.
- All imports remain staged. Even full coverage cannot establish eligibility, liquidity, current freshness or execution readiness.
