# Capital and risk policy design

Proposed deterministic engine for long-only delivery research. No approved loss tolerance, portfolio balance, default risk percentage or actionable proposal. The ₹10 lakh figure is planning context only. The monthly aspiration never enters sizing, scoring, simulations or permission checks.

## Inputs and outputs

The request freezes the decision time, plan and parent, original monetary budget, reconciled portfolio, available cash, reservations, holdings, pending obligations, instrument rules, price and time, invalidation, horizon, corporate events, adverse fills, scenario assumptions, correlation groups, cost schedule and policy versions.

| Result | Meaning |
|---|---|
| BLOCKED | Required information is absent, ambiguous, expired or unvalidated. Do not show a permitted quantity. |
| REJECTED | Evidence is sufficient to determine that a hard rule fails or no permitted lot fits. Explain the binding limit. |
| PASS | The specified assumptions fit every configured limit at this snapshot. Any material change requires a new evaluation. No order authority. |

Return all reason codes, inputs and per-rule headroom, proposed units, capital reserved, planned and stressed losses, costs, gross and net outcomes and snapshot expiry. Risk veto cannot be changed by an LLM. A favourable scenario cannot compensate for a hard breach.

## Sizing procedure

1. Validate market session, fresh price, identity, direction, tradability, lot, tick, settlement and cost coverage. Reject an invalid initial long setup when the proposed loss trigger is at or above entry. A protective exit above original cost for an existing winner is evaluated against current exposure separately.
2. Use decimal INR and instrument-specific tick rounding in the adverse direction. Let E be the adverse entry fill and X the adverse exit fill under a scenario. Both already include execution slippage. For a new position of q shares, capital required is q × E plus entry charges. Scenario loss is max(0, q × (E − X) + entry charges + exit charges). Do not subtract the same slippage twice.
3. Keep the planned invalidation fill separate from overnight gap, shock, spread, suspension and failed-exit scenarios. An unavailable credible exit estimate prevents a precise loss claim. The risk budget cannot guarantee a maximum realised loss.
4. For revisions, reserve realised losses including allocated costs against the original thesis budget. Remaining budget is max(0, original budget − cumulative realised loss debits). Realised gains do not replenish it. For retained units use actual remaining basis and unallocated entry costs. Count new costs once. Independently evaluate incremental downside from the current mark, so a profitable position can still consume portfolio risk capacity.
5. Bound units by spendable cash, existing reservations, deployment, liquidity and concentration. Find the largest permitted whole lot satisfying all checks. Search across fee discontinuities and recompute exact charges for the final quantity. A simple per-share division is insufficient with fixed fees. Zero permissible units means reject.
6. Recompute aggregate open loss, stressed common shocks, issuer, sector, ETF overlap and correlated exposure after the proposed change. Use dated holdings. Missing overlap evidence blocks any check that needs it. Never treat unknown exposure as zero.
7. Check daily, weekly and peak-to-current drawdowns on portfolio equity including marked open positions and external cash flow adjustments. Freeze the exchange calendar, valuation basis and reset convention. Reassess at confirmation and after partial fills.

## Charge research for engineering tests

Indicative source observations only. No executable fee schedule has been loaded. Each schedule needs effective start and end, broker plan, venue, security tax class, side, aggregation key, exact rate, taxable base, rounding rule, authoritative reference, retrieval date and reviewer. Gaps and overlapping versions block affected calculations.

| Component | Test distinction |
|---|---|
| Delivery STT | [NSE levies](https://www.nseindia.com/static/invest/first-time-investor-sebi-turnover-fees-stt-other-levies) lists 0.100% on each side for delivered company shares. Delivered equity-oriented fund units have nil purchase STT and 0.001% on sale. Verify fund classification for each ETF. |
| Stamp duty | The same NSE table lists 0.015% for ordinary delivery transfers on the buyer side. Keep special transactions separate. |
| Brokerage and depository | [Upstox pricing](https://upstox.com/brokerage-charges/) lists ₹20 per executed equity delivery order and ₹20 per sold scrip per day for DP. Verify plan, actual account terms, split orders and same-day aggregation. Never assume the data provider is the executing broker. |
| Other charges | Separate exchange and BSE group charges, regulatory levies, IPFT, GST on the applicable fee base and other actual levies. Verify by date. Account maintenance is a separate overhead. |
| Reconciliation | Compare expected charges with the [brokerage estimator](https://upstox.com/developer/api-documentation/get-brokerage/) where available and then the executed contract note and depository ledger. Record differences. Keep capital-gains and personal income tax outside per-trade charges. |

## Parameters awaiting evidence or owner decision

The owner chooses loss tolerance per thesis, aggregate and stressed capacity, deployment and concentration limits and drawdown responses. Empirical work estimates impact, spread, gap stress, liquidity participation, correlation windows and material switching advantage. Require versioned approval before use. No values inferred from account size.

For reallocations compare keeping, switching and holding cash over the same horizon from current marks. Include incremental costs, unfilled legs, adverse correlation and uncertainty. Preserve the original plan, reassess after any sale, and never assume proceeds are available before reconciliation.
