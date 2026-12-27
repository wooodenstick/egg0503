# Implementation log

## Research, decisions and retrospectives

Restored Neue Haas Grotesk throughout. Added annotated articles, evidence comparisons, plan acceptance before simulated fills, tighter stops, paper method governance, archived editions and performance letters. The separate static build runs mock calculations in the browser.

## Editorial phases 1 and 2

Added four mock editions, five recurring columns, sector illustrations, chart annotations, portfolio notices, contents, browser-local reading lists and visit summaries. Newsreader pairs with the local Haas files. Type Aa controls the pairing and reading preferences. No changes to execution or research rules.

## Editorial edition

Reworked the ten sections around a daily front page, monochrome charts and full-page research notes. Added local Neue Haas Grotesk fonts and a labelled AI illustration of Mumbai. The simulation and risk rules are unchanged.

## Simulation v2

Added ten method cards, local constrained objection selection, chronological portfolio tests and walk-forward comparison, exposure and drawdown limits, partial exits and cooldowns. Sim-1 history stays in the existing paper cluster. Existing holdings keep their original entry terms. An upgrade snapshot records the new scan. No production method is authorised.

## Local simulation

[Launch and usage](README.md). Implemented a React and TypeScript interface, FastAPI service and dedicated PostgreSQL paper ledger, with a deterministic ten-instrument fixture and 91 interactive sessions. Added isolated exchange evidence inspection, quarterly statement validation and recent news metadata. The market-data pilot still requires authenticated verification. Earlier design notes are plans, not current feature claims.

## Research and design review

Reviewed financial statements, news, filings, macro feeds and model licensing. Tested RSS metadata, decision envelope examples and an offline three-state briefing prototype. Added research methods, risk, validation, interface, security and test designs. No change to live trading permissions or provider integrations.

## Phase 1, local pilot

Added reference import, read-only provider adapter, PostgreSQL persistence, exchange calendar reconciliation, bounded multi-instrument history, sector profile option, revision-aware reviews, coverage checks, replay, payload audit and backup verification. Replaced the original single-day pilot path with a one-day call to the history importer.

Test evidence includes a public Wikidata reference import and a local PostgreSQL restore drill. All exchange market data in tests is simulated. A live provider connection, independent market reconciliation, trading eligibility and Phase 1 sign-off remain pending.
