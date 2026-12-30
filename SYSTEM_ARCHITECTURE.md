# Golden Egg V1 design

Target architecture. See [current pilot](PHASE1.md), [design review](RESEARCH_AND_DESIGN.md), [policy](INVESTMENT_CONSTITUTION.md), [working defaults](DECISIONS.md) and [delivery gates](DEVELOPMENT_ROADMAP.md).

## Audit

The project directory began empty under a home-directory Git repository. A dedicated repository now isolates project history. Windows host with about 16 GB RAM, 8 logical processors and Intel Iris Xe graphics. Python 3.11.9 and Node 22.16.0 available. The local pilot runs an isolated PostgreSQL 16 cluster with restricted imports and a tested recovery copy. Docker engine unreachable during the initial audit. Ollama absent from PATH. Kite Personal is the only active broker integration.

## Application boundary

One modular Python application with FastAPI, PostgreSQL and a separate worker using durable database jobs. Use an exchange calendar with Asia/Kolkata display and aware UTC instants. Deduplicate jobs by session, task and input version. Retry transient failures with limits. A failed job records incomplete coverage. A React and TypeScript client reads versioned responses. Keep model serving replaceable. Benchmark local inference before choosing weights.

Adapters → immutable observations → quality and time checks → frozen snapshot → parallel research → contradiction review → independent risk → append-only decisions → evaluation. Archive rejections and incomplete assessments. External text is untrusted. Models have no database write or execution permissions.

## Logical database schema, pending migrations

| Relation | Key and essential fields |
|---|---|
| instrument, listing | instrument ID, type, ISIN history. Listing ID, instrument ID, exchange, segment, symbol, series, valid interval. Prevent overlapping symbol assignments within exchange, segment and series. |
| session, corporate_action | Exchange, date, session ID, actual hours, exceptions, source version. Action ID, instrument, type, effective date, terms, knowledge time and revision. Preserve raw prices. |
| source, receipt | Source ID, rights scope and review expiry. Receipt ID, source, content digest, available time, received time, permission-aware archive reference. |
| bar_revision | Listing, interval, bar end and revision ID, raw decimal OHLC, volume, turnover, receipt, quality and superseded ID. Enforce idempotent replay. |
| snapshot, snapshot_item | Snapshot ID, cutoff, coverage, calendar and rule versions. Immutable membership by exact revision ID. |
| method_event, policy_version | Method and version, status, evidence, owner approval event, effective time. Policy version, digest, parent and approval. |
| decision, decision_event | Immutable decision ID and payload below. Append observations, links, evaluations and corrections by event ID. Deny application updates and deletes. |
| ledger_event | Ledger type, event ID, related decision, listing, quantity, decimal amounts, currency, effective time, costs and reconciliation status. |
| job_run | Task key, scheduled session, attempt, input version, actual times, coverage and error category. |

## Decision payload v1

Require ID, creation instant, origin, listing, cutoff, snapshot ID, environment, policy and method versions, thesis, supporting and opposing evidence IDs, unknowns, scenarios, evaluation horizon, invalidation rules, status and reasons. Preserve price timestamp, fundamentals, news, confidence basis, entry, exit, size, cost schedule, risk result and portfolio snapshot where applicable. Record explicit reasons for missing fields. Missing required trade fields prevent actionable status. Material revisions require parent ID, changed evidence and independent evaluation of both versions.

## Risk interface

evaluate(plan, portfolio_snapshot, market_snapshot, limits_version, cost_schedule, original_budget, realised_losses) returns verdict, reason codes, permitted quantity if determinable, exposure changes, planned loss, stressed loss, costs, assumptions and input versions. Use decimal money and exchange quantity rules. Distinguish blocked inputs from rejected risk and passing checks. A pass grants no order authority. Recheck eligibility and freshness at each revision. The reporting target is absent from all inputs.
