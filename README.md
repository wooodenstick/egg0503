# Golden Egg · local paper lab

[Open the running app](http://127.0.0.1:8473/) or double-click **Start Golden Egg.cmd** in this folder. The launcher reuses an existing local server or starts one. Keep its window open while using it. The app binds only to loopback. The first start initialises a PostgreSQL cluster and may take a minute.

![Golden Egg mock briefing](preview.png)

The local edition uses personal-use Neue Haas Grotesk trial fonts. The repository omits the trial binaries and falls back to Arial or the system sans-serif. To reproduce the local typography with appropriately licensed files, place the Display faces in `public/fonts/` as `disp-55roman.otf`, `disp-65medium.otf` and `disp-75bold.otf`. Use the same filenames with the `text-` prefix for the Text faces and include `text-56italic.otf`. Refresh the page after adding them.

## Read an edition

Briefing opens at the simulated close. Morning compares opening prices with the previous close. Midday averages the open and close, so it uses hindsight and must never be used as a trading signal. Weekend covers the five sessions ending on the displayed date. These are selectable views of one session. The portfolio alerts and research tools always use the latest simulation state. Only Next session advances the simulation.

Use Contents to jump to a column. Type Aa changes reading size and spacing. Save stores a read-only copy of a story or research note in this browser. Reading list, preferences and the last visit summary use local storage on this origin and persist across simulated runs. They are separate from the paper ledger. Since your visit compares the current state to the last page visit. The chart buttons jump to the low, high and latest observations. Focus a chart and use the left or right arrow to step through the series.

## Try the simulation

1. In Briefing, open the lead analysis or choose a security from the shortlist. Inspect the event, opposing case, targets, invalidation and costs. Open Decision, choose a quantity and record your reasoning. Accept plan saves the exact terms. Open paper position is separate and requires a fresh matching acceptance. Defer, Reject and Investigate further preserve the original evidence in Journal. No orders are sent.
2. Check Portfolio, then advance one session. The simulator evaluates stops, gaps, targets and five-session expiry. You can also close manually. Find the outcome and your notes in Journal.
3. Compare earlier decisions in Archive. After five sessions the original price move appears independently of paper P&L. Trade notes and exits are recorded separately.
4. In Settings try Stale, Incomplete or Suspended to exercise the veto. Restore Normal to resume. Limit changes affect new entries only. Start new run begins a fresh view and preserves prior events in the local database.
5. Open **Methodology**, choose the additional slippage per side, run the backtest and select a method to inspect fills. Compare the three chronological partitions with the expanding-window selection exercise. The test is repeatable and visible, so it cannot serve as an untouched validation sample.
6. Open a research note and select **Prioritise an objection**. A local Qwen model selects a source-backed follow-up from three choices. It cannot generate a buy, set confidence, alter quantities or see private notes.
7. Portfolio now tracks daily and weekly losses and peak drawdown. Reduce part of a paper position with a reason to check cost allocation and risk debits. Only a tighter stop may be recorded with later evidence and a risk check. The initial snapshot, risk ceiling, target and deadline are preserved. A loss blocks re-entry for five sessions including the loss day.

## Research and reviews

Select text within a paragraph or use Annotate passage to save a highlight. Alt + Up or Down moves between current articles. Focus narrows the article. Print / PDF uses the browser print dialog. The local question box guides selection of an objection from a fixed set. The model cannot answer arbitrary questions or change calculations.

Portfolio compares the original thesis with current signals and supports reduction, exit and an illustrative after-cost comparison with another eligible plan. Journal includes weekly letters, monthly performance reviews, trade retrospectives and a queue of hypotheses. Five-session follow-up is descriptive. A note never changes a rule. Archive files the text and cover reference of each edition on first viewing at a given revision. The local database role can append but cannot overwrite those records. Editions are distinct from the separate security snapshots.

Methodology can suspend individual paper methods. The example revalidation screen requires at least five new sessions, three completed trades and positive net results after ten extra basis points of slippage per side. These are exercise settings. Reinstatement requires separate explicit approval in the same session with the same limits. The global Settings modes are independent test scenarios. No test grants production approval.

## Isolated static demo

The Vercel project root is this directory. The checked-in configuration runs npm ci and npm run build:demo and serves dist. Use python -B check_demo.py after building to test a fresh profile with the configured headers. Pyodide runs the same mock calculation modules in a browser worker. Only fictional inputs belong here. No application server, local model, database credentials, staged evidence or trial font files are packaged. The demo requests locally installed Neue Haas Grotesk or falls back to Arial. A compatible web license and files are needed to guarantee the exact typeface online.

Records are replayed from browser IndexedDB per origin and simulation code hash. Clearing site data removes them and a changed engine starts a separate history. Use one tab at a time. This disposable demo has no server-backed audit or cross-device sync.

## What is simulated

All ten instruments, events, fundamentals, price history, the 91-session weekday calendar and the ₹10 lakh opening ledger are fictional. The ten experimental screens share an eligibility and risk layer. The interactive paper lab operates at a simulated close. The historical engine enters at the next open. No streaming, automatic daily schedule, real balances, production approvals, calibrated probabilities or broker orders are enabled.

All nine limit defaults are fictional exercise parameters. The toy fee of ₹10 plus 0.18% on each side and gap scenario are unrelated to broker terms. Paper P&L is net of these illustrative costs. The lab models simplified sector and ETF overlap, trailing correlations, drawdown and partial exits. Actual market impact, settlement, taxes, dividend entitlements, corporate-action adjustments and depository charges remain unverified. See [v2 experiment notes](LAB_V2.md).

## When Upstox activates

Use [the connection instructions](PHASE1.md). Launch **Check Upstox.cmd** from this directory, choose a completed NSE session and an ordinary equity, confirm your access and enter the read-only token at the hidden terminal prompt. Do not put secrets in the app, chat or files. The launcher stages prices, calendar and actions, with optional private quarterly financial facts and first-page news counts. It does not request orders or holdings.

In Settings choose **Inspect local imports**. This opens the separately stored Phase 1 evidence and shows recent reviews, raw OHLCV, coverage warnings and any supplemental facts. The dashboard remains fictional. Missing provider inputs are never replaced with synthetic values. The first authenticated run must establish provider permissions, actual field shapes, release timestamps, corporate action basis, venue identity and independent price agreement before production research can be connected.

## Storage and rebuild

- The simulation uses ~/.golden-egg/simulation-v1 and the real-data pilot uses ~/.golden-egg/phase1. The browser never receives the broker token. Each ledger mutation carries an expected revision and runs inside a serialised transaction. The lab role can append rows and cannot edit them. The reset action hides older runs from the current view.
- This local prototype trusts the Windows user. Keep it off shared machines and public networks. Do not enter private account details in notes. The Phase 1 backup utility does not cover the simulated database.
- Windows, PostgreSQL 16 binaries, Python 3.11, Node 22. On another Windows installation create .venv, install requirements.txt, then run npm ci and npm run build. Run app.py with that virtual environment. Generated web assets do not require internet access at runtime.
- Use EGG_INTEGRATION=1 with python -B -m unittest -q to include isolated database tests. For the browser test run check_lab.py in the app environment with a python command on PATH that has Playwright and Edge. It runs on port 18473 with a disposable cluster. No provider credentials needed.
- The [design review](RESEARCH_AND_DESIGN.md) describes the larger target. This README is the current implementation boundary.
