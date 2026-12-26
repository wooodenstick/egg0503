# Evidence required before release

Passing an offline test establishes behaviour for its inputs only. No live market quality, issuer history, security assurance or financial performance is inferred.

| Layer | Current evidence | Further gate |
|---|---|---|
| Phase 1 | Python unit checks, simulated provider calls, isolated PostgreSQL, successful local restore of Wikidata payload | Authenticated NSE, BSE, equity, ETF and index checks plus independently permitted comparison |
| RSS | One-time metadata probes in Python and Windows | Dates, timezones, repeated polling, rights, safe XML, duplicates, missed items, corrections, source outages |
| Decisions | Design schema and 20 structural examples | Resolve actual references, detect forged approvals, test cutoff ordering, simultaneous revisions, stale risk and ledger separation |
| Briefing | Static state comparison | Real coverage reconciliation and accessibility with keyboard, screen reader and narrow layouts |
| AI | Candidate and evaluation protocol only | Rights-cleared benchmark, evidence-span verification, adversarial review, measured latency and memory |
| Methods | Falsifiable experiments only | Point-in-time data, untouched validation, realistic fills, paper evaluation and human approval |
| Risk | Design rules only | Independent arithmetic and charge reconciliation, portfolio stress, actual approved settings |
| Security | Local isolation, restricted import role, DPAPI key protection | Runtime credential separation, off-device recovery, least privilege, authentication and audited deployment |

## Reproduce the checks

Run the Phase 1 tests with EGG_INTEGRATION=1 in the [pilot environment](PHASE1.md). Run python -B design/check_contract.py using an interpreter with jsonschema 4.26.0. This optional design dependency is separate from runtime requirements. Open design/briefing.html offline and switch all three states. Do not enter account information into the preview.

## Financial regression cases to implement

- Whole-lot sizing around the last affordable unit, fixed charges that make one lot unviable, zero invalidation distance, adverse gaps, overnight suspension and fees that change by date.
- Same-day partial exits in one scrip versus different days, multiple orders, equity versus verified equity-oriented fund classification, unknown BSE group and ambiguous schedule overlap.
- Partial loss followed by wider invalidation. The original budget must not increase. A profitable reduction cannot silently reset losses. Test incorrect double counting of costs on retained shares.
- Shared industry exposure via ETF and direct positions, missing weights, stale balances, correlated shocks, withdrawals and drawdown resets over exchange holidays.
- Missing revisions, delayed earnings publication, financial year change, same issuer on both exchanges, wrong scale, annual detail under quarterly summary, changed symbol and distributions already included in adjusted returns.
- Model and user disagreement, rejected opportunity without a fill, independent paper results, original horizon after exit, overwritten history, partial outages and empty-result semantics.

## First authorised connection

Start with read-only access. Use a recent completed session and a confirmed current listing. Record HTTP status without secrets, returned keys, date, timestamps, exact observations, adjustment assumptions and discrepancies. Repeat unchanged inputs, then exercise range ingestion, duplicate detection, missing data and corrected history. Validate each input category independently and retain blockers. Do not promote the entire pipeline because one request succeeded.
