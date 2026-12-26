# Simulation v2 operating notes

Use [Golden Egg](http://127.0.0.1:8473/) on the Windows machine. **Start Golden Egg.cmd** reopens it. The dashboard, backtests and local model use fictional inputs. Real imports remain in the separate review area.

## Research

[Ten fixed rules](methods.py) cover momentum, range breakouts, pullbacks, mean reversion, earnings response, corporate events, rotation, basket-relative strength, ETF participation and volume. Each screen receives completed bars through the cutoff. Mock sales and margins are fixture constants, periodically reissued, and events recur on a simulated calendar. They are unsuitable for validating a financial hypothesis. The nine-equity equal-weight basket and sectors include the company being studied. A method match is an observation, not an independent vote.

Prices, volume, industry strength and event age enter separate checks. A common filter rejects missing methods, insufficient liquidity, excessively distant stops and weak-business cases without relative and volume support. Without a recent event, equities require unusual participation, relative strength and sector confirmation. Windows and thresholds are deliberately illustrative. Each security panel lists matched and unmatched rules and opposing arguments. The union ranks eligible names by excess return without counting duplicate discoveries.

## On-device inference

The installed [GGUF model](https://huggingface.co/ggml-org/Qwen3-0.6B-GGUF/tree/afe8ad3577aa22500b3cd1c880f153b3b0e1cae8) is Qwen3 0.6B Q4_0, Apache 2.0, approximately 429 MB on disk. It lives in ~/.golden-egg/models outside the synced repository. [Setup](setup_model.py) pins a revision and verifies SHA-256 before installation. The local interpreter uses llama-cpp-python 0.3.38. For a new Windows Python 3.11 environment install the base requirements and then run:

```powershell
python -m pip install --only-binary=:all: --extra-index-url https://abetlen.github.io/llama-cpp-python/whl/cpu llama-cpp-python==0.3.38
python setup_model.py
```

Select **Prioritise an objection** in a current instrument. The CPU subprocess receives three internally constructed evidence snippets, no account fields, tokens or owner notes. It returns a single grammar-constrained source index. The application displays the corresponding existing fact, challenge and investigation prompt. The model cannot issue new financial claims or change a risk calculation. The process is serialised, caches identical inputs locally and releases model memory after inference. Missing weights, bad checksums, malformed responses or timeout leave manual evidence available. There is no cloud fallback. This is bounded prioritisation, not a validated filing reader or an autonomous investment analyst.

## Historical tests

**Methodology → Run backtest** creates separate shared-capital ledgers for each method and for their union. Changing slippage or limits and rerunning creates another result. **Saved experiments** restores a prior test, including its settings and version. Records are append-only under the app role. A fresh simulation hides older runs.

- Each window starts with ₹10 lakh. The prior close determines the setup. Entry uses the next open with an adverse fill penalty. Recheck quantity and reject openings outside the stop and target. Use the smaller affordable quantity. No borrowing and no spending proceeds from a later exit.
- Orders reserve cash, sector, correlated exposure and risk in rank order. Protective exits start on the entry bar. Opening gaps use the opening price. When both levels trade after opening inside the range, the adverse path wins. Otherwise exit by the fifth close. New entries near a partition boundary are excluded unless a complete horizon fits.
- The rule definitions are fixed. Training and validation labels describe time intervals, not fitted parameters. Sessions 17–45, 46–65 and 66 onward are separate ledgers. The walk-forward exercise selects by historical net result at each boundary, stays in cash if no rule is positive and tests on the next block of up to 20 sessions with at least five remaining. Each fold starts flat. No outcomes from the test block select its method.
- Gross result includes adverse fill adjustments. Net also subtracts simulated charges. Drawdown and daily returns use net liquidation marks. Profit factor and Sharpe can be undefined. The reference is an equal-weight, frictionless buy-and-hold basket, not a matched-risk tradable index. Test selection, repeated viewing and synthetic patterns preclude performance claims.

## Risk and changes

The nine owner-editable sandbox fields are whole rupees. Defaults include deployment ₹7 lakh, correlated capital ₹2.5 lakh, daily loss ₹10,000, calendar-week loss ₹20,000 and peak drawdown ₹50,000. The [risk module](risk.py) computes remaining caps in paise. Prior 15-session correlations of at least 0.70, zero variation or overlapping fund holdings are treated conservatively. Positions that overlap consume their full mark. The synthetic ETF contains MESA, ORIN and FENN. No exposure estimate implies independence.

Stress uses at least 5% below the stop or three trailing standard deviations, whichever is greater. The larger of stressed original loss or mark-to-stress giveback is reserved. The paper book marks daily and ISO-week loss versus prior close and week start, plus drawdown from peak net value. Caps control new entries. Tighter settings do not forcibly liquidate existing holdings. The remaining budget can be exceeded by adverse gaps or extra exit charges.

Partial exits require a note. Entry basis is allocated by remaining units with integer residuals retained in the open lot. Each exit charges a new simulated fee. Realised losses debit the opening stress allowance. Profits do not restore it. No averaging down, stop widening or silent horizon extension is available. A losing exit blocks another entry in that security for five sessions including the loss date.

## Before real use

The authenticated API and staged evidence must be verified on the actual account. Connect a point-in-time panel of licensed prices, contemporaneous universe, ETF constituents, corporate actions and filing vintages to the rule interface. Do not use current company snapshots to reconstruct past availability. Confirm historical costs, calendars, instrument restrictions, liquidity and independent comparisons. Recalibrate hypotheses, freeze an untouched test, demonstrate forward paper behaviour and obtain explicit owner approval for real risk limits and method versions. Turning on Upstox alone never lifts those gates.
