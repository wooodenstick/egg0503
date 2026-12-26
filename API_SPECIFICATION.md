# V1 interface proposal

Design only. No API server, remote access or trade submission route is implemented. The command line remains the Phase 1 interface. Use a single private authenticated origin, versioned JSON and decimal strings with explicit currency, units and timestamp offsets.

| Route under /v1 | Request and result |
|---|---|
| GET /briefings/latest | Session, cutoff, last successful run, expected and observed universe, unavailable inputs, coverage, portfolio risks, research, rejections and next checks. |
| GET /securities/{listing}/evidence | Require as_of. Return source IDs, known-at times, instrument mapping, periods, scope, versions and gaps within rights. |
| POST /investigations | Dated listing and neutral question. Return asynchronous job ID. Store any directional owner input separately until baseline assessment freezes. |
| GET /investigations/{id} | Discovery branches, independent thesis, conflicts, scenarios, methodology, risk and dated evidence. Show the owner comparison only after reveal. |
| GET /decisions/{id} | Original immutable envelope, linked revisions, evaluation horizon and current eligibility with reasons. |
| POST /decisions/{id}/events | Owner observation, rejection or request for reassessment. A new event cannot edit a financial calculation. |
| POST /journal/fills | Confirmed manual fills with venue, broker reference, time, actual quantity, execution price, charges and ledger type. Reject duplicates. Corrections append reversals. |
| POST /methods/{version}/approvals | Explicit owner approval bound to an immutable validation packet. Restricted or suspended methods need renewed validation. |
| GET /health/coverage | Last attempt, last success, source lag, coverage denominator, next check and failure code per source. Omit credentials and private payloads. |

## Failure and concurrency rules

- Distinguish complete with no qualifiers, partial analysis, failed analysis and no run. Never carry a previous success into a fresh timestamp. A list of zero entries without coverage is invalid.
- State-changing requests carry a unique idempotency key, authenticated actor, input revision and request digest. Repeat identical requests by returning the original result. Reject conflicting payloads or stale revisions with 409. Invalid fields yield 422. Dependency failure without usable output yields 503. Queue admission yields 202.
- An expired snapshot forces recomputation. Include a machine reason and readable next action for expired quotes, stale portfolios, contradictory calendars, missing approvals, unavailable fees and ambiguous identity. Actual broker credentials never transit the browser.
- A separate worker claims a dated job with lease expiry and attempt history. Dedupe on session, phase, scope and input version. Respect per-source request budgets. Retry transient errors with bounded delay. Quarantine schema drift, entitlement failures and persistent inconsistencies. Catch-up after downtime creates a new cutoff.
- The read service uses immutable snapshot references. Role separation prevents model output from writing decisions directly. No client-supplied status, approval or risk value overrides server-side checks.
