# Golden Egg research and design review

27 December 2026 · Private research · Phase 1 remains open

**Recommendation.** Use only Kite Personal for account snapshots. Keep market research simulated.

[Open the interactive morning briefing study](design/briefing.html) to compare a failed search, a complete search without qualifying trades and a candidate awaiting confirmation. The preview has no live data.

## Decisions that change the design

1. Evidence extraction must work with AI disabled. The machine had limited free memory during inspection. Benchmark a small local model only after a baseline and review set exist.
2. No owner risk amounts, cost schedules, statistical performance or production approvals have been supplied. Keep all opportunities research-only.

## Review by question

| Question | Design |
|---|---|
| What information can we obtain and keep? | [Source review and feed test results](RESEARCH_SOURCES.md) · [Provider comparison](DATA_SOURCES.md) |
| What would a morning look like? | [Briefing study](design/briefing.html) · [Interface rules](UI_DESIGN_SYSTEM.md) |
| How would we investigate a trade? | [Research methods and first experiment](ANALYTICAL_METHODS.md) · [Local AI candidates](LOCAL_AI.md) |
| How would we test whether it works? | [Backtesting protocol](BACKTESTING_FRAMEWORK.md) · [Testing strategy](TESTING_STRATEGY.md) |
| What prevents an unjustified recommendation? | [Policy](INVESTMENT_CONSTITUTION.md) · [Risk and costs](RISK_FRAMEWORK.md) · [Decision archive](DECISION_RECORD_SPEC.md) |
| How would the pieces connect? | [Architecture](SYSTEM_ARCHITECTURE.md) · [Proposed API](API_SPECIFICATION.md) · [Security](SECURITY_AND_COMPLIANCE.md) |
| What works today? | [Phase 1 pilot](PHASE1.md) · [Schema](DATABASE_SCHEMA.md) · [Field definitions](DATA_DICTIONARY.md) |

## Verification ledger

- All 31 existing tests passed with the disposable PostgreSQL integration enabled and simulated provider data.
- All 20 decision design examples passed after correcting timezone validation. The envelope alone cannot verify approval, profitability or truth.
- All three briefing states, first disclosure expansion and horizontal fit passed in headless Edge at 360, 768 and 1440 pixels. No live dashboard was built.
- Four official RSS endpoints were probed. The source review records runtime and field differences. No recurring collection started.

Next external dependency is account activation. Follow the [first connection checklist](TESTING_STRATEGY.md) before enabling any provider-backed research. No subscription, cloud deployment, model download or real order was initiated.
