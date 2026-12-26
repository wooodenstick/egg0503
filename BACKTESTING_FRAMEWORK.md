# Validation protocol

Design only. No return estimate or claim of an edge. The first experiment is defined in [research methods](ANALYTICAL_METHODS.md).

## Before a run

Register an immutable run ID, author, rationale, rejection conditions, universe and exclusions, data rights, corporate action basis, decision clock, benchmark, horizon, feature code, fee schedule, slippage model, family of variants, uncertainty method, split boundaries and last permitted tuning date. Store every failed and abandoned variant. Assign a new ID when a hypothesis changes.

Separate three modes. Actual replay requires receipt and availability by the cutoff. Historical reconstruction uses demonstrable as-published vintages with known release times and is labelled retrospective. Forward paper evaluation stores observations as they arrive. Never combine these modes in a performance series.

## Timeline and leakage barriers

1. Reserve a final chronological period before inspection. Within the earlier period use expanding or rolling training windows followed by strictly later validation windows.
2. Split by exchange sessions across the entire cross-section. For each example preserve feature start, decision time and last time needed to label its outcome. Purge training labels that reach into validation. Exclude adjacent observations when information windows overlap. Compute gaps from actual horizons and publication delays.
3. Fit missing-data handling, normalisation, market regimes, parameters, selection and calibration within training only. Never let changing classifications or later restatements rewrite historical features.
4. Treat related listings, repeated releases and clustered market shocks as dependent. Preserve point-in-time membership, corporate events, cash distributions, delistings, halts, zero volume and exits that cannot fill. Report results on the covered sample only.
5. Freeze one candidate before the untouched test. A decision to tune after seeing that period consumes it. Require new independent evidence. Register the number of trials and explain how selection bias was assessed.

[TimeSeriesSplit](https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.TimeSeriesSplit.html) documents temporal ordering and a gap option. A row-count gap alone cannot protect an irregular panel with overlapping labels. The literature on [backtest overfitting](https://papers.ssrn.com/sol3/papers.cfm?abstract_id=2326253) motivates logging all variations.

## Execution conventions

- Signals generated after close can first act on a later executable observation. An indicative quote, previous close or OHLC high/low does not prove a fill.
- Simulate whole permitted units, cash reservations, simultaneous claims on capital, partial fills, expiry, price bands and liquidity. Book both legs with effective-dated charges. Include dividends only once. Separate price return and total return.
- If both stop and target occur in the same daily range, report pessimistic and optimistic bounds and mark sequence unknown. Use finer licensed observations only if available. Gaps can exceed stops. Missing exit evidence remains unresolved.
- Compare net outcomes with cash, an investable comparable benchmark and a simpler strategy using the same information budget. Report gross and net separately. Stress worse fills, delayed execution and missing sectors. No costs supplied means economics unavailable.
- Preserve the underlying market path for rejected and unfilled proposals. A favourable hypothetical outcome never enters realised P&L.

## What earns consideration

Report full sample funnel, unique event count, dependence-aware uncertainty by session blocks and issuer clusters, net expectancy, payoff distribution, turnover, drawdown, time under water, exposure, benchmark excess and sensitivity by regime. Document annualisation, return denominator and risk-free assumption for Sharpe and Sortino. Leave metrics undefined when denominators fail. Compare paired decisions on common information and separate selection, sizing, timing and execution effects.

A numeric probability needs a fixed event definition and horizon, calibration on separate data, independent reliability plots with bin counts, Brier score and log loss versus base rate. See [calibration guidance](https://scikit-learn.org/stable/modules/calibration.html). Reject unsupported precision in sparse regimes. Directional accuracy and net profitability are separate endpoints.

Before promotion, provide reproducible artifacts, independent review of leakage and costs, out-of-sample evidence, representative paper observations, risk compliance and an owner approval event for this exact version. No arbitrary win-rate cutoff. Log drift in input coverage, fills, economic performance and calibration. A serious integrity failure stops affected methods. Diagnose deterioration before modifying the method. Restriction or suspension requires evidence. Reinstatement requires revalidation and owner approval.
