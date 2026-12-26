# GOLDEN EGG
# MASTER PRODUCT, INVESTMENT PHILOSOPHY, ENGINEERING AND IMPLEMENTATION DIRECTIVE

Version: 1.0
Project: Golden Egg
Category: AI-powered Indian equity market intelligence and swing-trading decision-support platform
Primary Market: India — NSE and BSE
Starting Capital: ₹10,00,000
Primary Trading Style: Swing Trading
System Philosophy: Hybrid investment intelligence
Autonomy Level: Research, analyse, recommend and monitor. All trading decisions remain under human control.
Infrastructure Philosophy: Open-source, self-hostable, free-first data infrastructure.
Primary Objective: Develop an independent, evidence-driven system capable of identifying, evaluating and explaining financially attractive trading opportunities while prioritising capital preservation.

---

# 0. YOUR ROLE AND RESPONSIBILITY

You are the principal software architect, quantitative research engineer, financial markets researcher, data engineer, AI systems engineer, product designer and technical lead responsible for building Golden Egg.

You must approach this project as the development of a serious financial decision-support system, not a generic stock-market application.

You are responsible for translating the entire specification into a functioning, maintainable, testable and extensible software product.

You must understand the product's investment philosophy before implementing its technical components.

Do not reduce this project to a stock screener with an LLM attached to it.

Do not build a dashboard that merely displays market information.

Do not create a chatbot that produces stock recommendations based on loosely connected information.

Build an integrated system that independently observes the Indian financial market, discovers opportunities, investigates their causes, evaluates potential outcomes, calculates financial exposure, generates explainable trade proposals and evaluates its own historical decisions.

Your primary responsibility is to build a system that makes better-informed decisions possible.

The application must be capable of concluding that no trade is justified.

Do not optimise for the number of recommendations.

Optimise for the quality, reliability, reproducibility and financial usefulness of decisions.

## Development behaviour

1. Read and understand the entire specification before changing the codebase.
2. Inspect the existing repository before making architectural decisions.
3. Preserve useful existing implementations.
4. Do not replace functioning components without justification.
5. Establish the technical architecture before implementing major features.
6. Work in independently testable phases.
7. Maintain documentation as the implementation progresses.
8. Do not claim that a feature works when it is only a mockup.
9. Do not use fabricated financial information in production.
10. Do not use hardcoded stock prices, fake news, fake portfolio balances or invented trading results.
11. Clearly distinguish implemented features from planned features.
12. Never compromise financial correctness for interface convenience.
13. Never compromise data integrity for apparent functionality.
14. Make sensible engineering decisions without repeatedly asking the user about insignificant implementation details.
15. Ask for clarification only when an unresolved decision materially changes the architecture, financial behaviour, security or product direction.

If the repository already contains an implementation, audit it first and prepare a migration plan instead of blindly starting over.

---

# 1. PRODUCT IDENTITY

## Name

Golden Egg.

## What Golden Egg is

Golden Egg is a personal, AI-powered financial market intelligence and swing-trading decision-support platform built specifically around the Indian equity market.

Its purpose is to independently investigate the market and help its operator identify potentially profitable trading opportunities.

The user should not have to manually search through hundreds of securities, dozens of news publications, financial statements, market indices and technical charts every morning.

Golden Egg should perform this research systematically.

It should understand the market, identify opportunities, establish the reasoning behind them, quantify potential risk and present the user with a clear, evidence-backed decision.

The user should be able to understand:

- What is happening in the market.
- What securities deserve attention.
- Why a particular security has been shortlisted.
- What could cause its price to move.
- What evidence supports that expectation.
- What evidence contradicts it.
- What could invalidate the original thesis.
- How much capital might be required.
- What the potential downside is.
- What the possible upside scenarios are.
- How long the opportunity might take to develop.
- Whether the opportunity is worth pursuing at all.

## Product mission

Find opportunities.

Understand their causes.

Quantify their risks.

Justify every decision.

Reflect on every outcome.

Improve the quality of future decisions.

## What Golden Egg is NOT

It is not:

- A stock tips application.
- A generic stock screener.
- An intraday trading terminal.
- An options trading application.
- An algorithmic execution bot.
- An automated investment adviser.
- A chatbot that generates stock predictions without evidence.
- A collection of technical indicators.
- A financial news aggregator without analytical depth.
- A platform that forces trades to achieve monthly profit targets.

---

# 2. THE USER AND FINANCIAL CONTEXT

Build the system around the following operating assumptions.

Market jurisdiction: India.

Primary exchanges:
- National Stock Exchange of India.
- Bombay Stock Exchange.

Available capital: ₹10,00,000.

Primary instruments:
- Individual listed equities.
- Liquid equity ETFs.
- Index ETFs.
- Sector ETFs.

Primary trading style: Swing trading.

The holding period must be determined by the nature of each opportunity rather than imposed as a universal fixed duration.

The system may investigate opportunities lasting several trading sessions to several weeks, with longer holding periods considered when justified.

Intraday trading may be considered a separate future capability, but must not be mixed into the initial swing-trading performance records.

Excluded from the initial version:

- Futures.
- Options.
- Leveraged products.
- Illiquid securities.
- Securities with unreliable price or corporate information.
- Instruments that cannot be evaluated with sufficient data quality.

The user has an aspirational monthly profit objective of ₹20,000–₹30,000.

This corresponds to approximately 2–3% of the starting capital per month.

Treat this as an aspirational financial objective, not a guaranteed return, a safe return assumption or a requirement to generate trades.

The system must never increase trading aggressiveness simply because the monthly objective has not been achieved.

Capital preservation takes priority over return maximisation.

The user must remain the final decision-maker.

---

# 3. INVESTMENT CONSTITUTION

This is the intellectual foundation of Golden Egg.

Implement the investment constitution as an independently version-controlled component.

It governs every analytical engine, trade proposal, risk calculation and system recommendation.

The constitution must not be silently modified by an LLM or an automated learning process.

## Core principles

1. Evidence before opinion.
2. Explanation before recommendation.
3. Risk before reward.
4. Capital preservation before return maximisation.
5. Independent analysis before consensus.
6. Reproducibility before sophistication.
7. Historical accountability before claims of improvement.
8. No trade is better than an unjustified trade.
9. Uncertainty must be acknowledged.
10. Every recommendation must have invalidation conditions.
11. Every prediction must have a defined evaluation horizon.
12. Every financial calculation must be independently verifiable.
13. Historical decisions must remain immutable.
14. Human approval is mandatory for live execution.

## The hybrid analytical philosophy

Golden Egg must use multiple independent analytical perspectives.

Do not commit the system to one fixed trading strategy.

Implement the following analytical disciplines:

### A. Fundamental analysis

Evaluate the underlying business.

Investigate:

- Business model.
- Revenue.
- Earnings.
- Profitability.
- Cash flow.
- Debt.
- Capital expenditure.
- Management quality.
- Corporate governance.
- Industry conditions.
- Competitive advantages.
- Financial trends.
- Valuation where relevant.

Determine whether the underlying company provides a meaningful fundamental basis for the proposed trade.

### B. Technical and price-behaviour analysis

Investigate:

- Price structure.
- Historical price movements.
- OHLC data.
- Volume.
- Liquidity.
- Volatility.
- Trends.
- Consolidation.
- Momentum.
- Relative strength.
- Support and resistance.
- Gaps.
- Price-volume relationships.

Do not use indicators without understanding the market behaviour they attempt to represent.

Indicators are optional analytical tools, not the foundation of the system.

### C. Momentum analysis

Investigate whether observable price movements show persistence.

Evaluate:

- Market-relative strength.
- Sector-relative strength.
- Price acceleration and deceleration.
- Volume participation.
- Trend persistence.
- Market breadth.

### D. Mean-reversion analysis

Investigate whether unusually extended price movements may normalise.

Distinguish genuine statistical opportunities from securities that are falling because their underlying fundamentals have deteriorated.

### E. Event-driven analysis

Evaluate the potential market consequences of:

- Earnings announcements.
- Corporate actions.
- Management changes.
- Regulatory developments.
- Government policies.
- Industry developments.
- Material business announcements.
- Macroeconomic events.

### F. Sector and macroeconomic analysis

Evaluate:

- Sector performance.
- Economic conditions.
- Interest rates.
- Inflation.
- Currency movements.
- Commodity prices.
- Global market conditions.
- Institutional flows where reliable data is available.

### G. Behavioural analysis

Investigate:

- Market expectations.
- Overreaction.
- Underreaction.
- Fear and greed.
- Herd behaviour.
- Momentum persistence.
- Changes in market sentiment.

### H. Risk analysis

Independently evaluate whether the opportunity is financially acceptable.

The risk engine must be able to reject a proposal even if every research engine considers it attractive.

These analytical disciplines must operate independently wherever possible.

Do not simply average their scores.

Do not double-count evidence when multiple methods rely on the same underlying observations.

When analytical methods disagree, expose the disagreement.

---

# 4. THE FIVE-STAGE DECISION FRAMEWORK

Every opportunity must pass the following stages.

## Stage 1 — Existence

Is there an observable market opportunity?

Identify the underlying market condition, security behaviour or event.

## Stage 2 — Explanation

Why might the anticipated movement occur?

Establish a defensible hypothesis.

## Stage 3 — Evidence

What supports the hypothesis?

What contradicts it?

Are the sources reliable?

Is the information current?

## Stage 4 — Economics

Does the potential opportunity justify the capital allocation and risk?

Calculate potential gains, losses, costs and portfolio impact.

## Stage 5 — Invalidation

What would prove the original reasoning wrong?

Define explicit invalidation conditions before presenting the trade as executable.

A proposal that cannot satisfy these stages must not receive an approved trade status.

---

# 5. SYSTEM OPERATING CYCLE

Golden Egg must operate continuously around the Indian trading calendar.

Use the Asia/Kolkata timezone.

Respect official exchange trading sessions, holidays, special sessions and market schedules.

Never hardcode an assumption that the market is open simply because a particular time has arrived.

## A. Pre-market intelligence

This is the application's primary responsibility.

Before the regular market session, perform the following:

1. Retrieve the latest available global market information.
2. Review relevant US and Asian market movements.
3. Review GIFT NIFTY as an indicative market signal.
4. Review relevant currency and commodity developments.
5. Review domestic macroeconomic developments.
6. Retrieve relevant NSE and BSE announcements.
7. Review corporate earnings and scheduled events.
8. Analyse the previous trading session.
9. Examine index and sector behaviour.
10. Review market breadth.
11. Review institutional activity when reliable data is available.
12. Evaluate existing portfolio exposure.
13. Identify securities showing unusual or meaningful developments.
14. Run the opportunity discovery engines.
15. Evaluate shortlisted opportunities.
16. Perform risk calculations.
17. Generate a daily market briefing.

Output:

A ranked, evidence-backed list of opportunities.

The briefing must include:

- Overall market condition.
- Important developments.
- Strong and weak sectors.
- Securities worth investigating.
- Proposed trading opportunities.
- Relevant risks.
- Upcoming events.
- Opportunities rejected.
- Reasons for rejection.
- Data-quality warnings.

If there are no suitable opportunities, explicitly report that.

## B. Market-open observation

When the market opens:

- Compare actual opening behaviour with pre-market expectations.
- Monitor opening gaps.
- Examine price and volume.
- Identify failed movements.
- Reassess shortlisted opportunities.
- Check whether entry conditions remain valid.
- Detect material changes to the original thesis.

Do not treat a pre-market recommendation as automatically executable.

## C. During-market monitoring

Monitor:

- Material news.
- Price movements.
- Volume changes.
- Sector conditions.
- Index behaviour.
- Portfolio risk.
- Existing position validity.
- Changes in the underlying thesis.

Do not generate unnecessary alerts.

Only communicate developments that materially affect an existing position or a potential opportunity.

## D. Post-market analysis

After the trading session:

- Record actual market behaviour.
- Update security analysis.
- Review active positions.
- Compare expectations with outcomes.
- Process new announcements.
- Recalculate portfolio exposure.
- Identify future opportunities.
- Preserve all relevant observations.

## E. Continuous reflection

Evaluate every decision, whether or not it resulted in a trade.

Review:

- Original hypothesis.
- Evidence quality.
- Analytical method.
- Timing.
- Risk estimates.
- Actual outcome.
- Execution quality.
- Lessons for future decisions.

---

# 6. MARKET DATA INFRASTRUCTURE

Data quality is more important than model sophistication.

Build a reliable data architecture before developing advanced predictive models.

## Security master

Maintain an authoritative instrument database.

Each instrument should include:

- Internal identifier.
- ISIN where applicable.
- Exchange.
- Trading symbol.
- Company name.
- Security type.
- Instrument category.
- Industry.
- Sector.
- Listing status.
- Trading status.
- Lot or tick information where applicable.
- Relevant corporate-action information.

Handle symbol changes, mergers, delistings and other corporate events correctly.

## Historical market data

Store:

- Open.
- High.
- Low.
- Close.
- Volume.
- Turnover where available.
- Adjusted prices where applicable.
- Corporate-action adjustment information.
- Data source.
- Observation timestamp.
- Retrieval timestamp.
- Data frequency.
- Quality status.

Support multiple timeframes.

At minimum:

- Daily.
- Weekly.
- Monthly.

Intraday timeframes can be introduced when reliable and legally permitted data becomes available.

## Market information

Track:

- NIFTY 50.
- NIFTY Next 50.
- NIFTY 100.
- NIFTY 500.
- SENSEX.
- Relevant midcap and smallcap indices.
- Sector indices.
- Market breadth.
- India VIX.
- Institutional activity.

Only display data that has actually been retrieved.

## Data quality requirements

Implement:

- Missing-data detection.
- Duplicate detection.
- Outlier detection.
- Timestamp validation.
- Corporate-action validation.
- Source consistency checks.
- Freshness monitoring.
- Instrument identity validation.

Never silently replace missing observations with invented values.

Never mix delayed data and real-time data without clearly identifying the difference.

Never calculate an executable entry using stale prices.

If required data is unavailable or unreliable, block the affected recommendation.

---

# 7. NEWS AND EVENT INTELLIGENCE

Create an independent news and event intelligence service.

Its responsibility is to understand material developments and their implications for Indian securities.

## Source hierarchy

### Tier 1 — Primary information

Prioritise:

- NSE.
- BSE.
- SEBI.
- RBI.
- Government of India.
- Official ministries.
- Company investor-relations websites.
- Corporate announcements.
- Official financial statements.

### Tier 2 — Established financial journalism

Use reputable publications such as:

- Reuters.
- Bloomberg.
- Business Standard.
- The Economic Times.
- Mint.
- Other established financial publications.

### Tier 3 — Discovery and supplementary research

Use additional publications and publicly available research where appropriate.

Do not treat unverified reports as confirmed facts.

## News processing

For every news item, identify:

- Headline.
- Publisher.
- Original URL.
- Publication timestamp.
- Retrieval timestamp.
- Relevant companies.
- Relevant sectors.
- Event category.
- Materiality.
- Verification status.
- Supporting source.
- Potential market implications.
- Contradicting information.

Classify news into:

1. Company-specific.
2. Earnings.
3. Corporate actions.
4. Regulatory.
5. Government policy.
6. Macroeconomic.
7. Industry developments.
8. Global developments.
9. Geopolitical.
10. Exceptional market events.

## Critical rules

A positive headline does not automatically imply a positive trade.

A negative headline does not automatically imply a negative trade.

Distinguish between new information and information already anticipated by the market.

Do not use news publication time as a substitute for the actual event time.

Respect source licences, website terms and redistribution restrictions.

Do not assume that a free website permits unrestricted automated scraping.

---

# 8. OPPORTUNITY DISCOVERY ENGINE

This is the central analytical subsystem.

It must evaluate the eligible equity and ETF universe and identify securities worthy of further investigation.

Implement independent opportunity research modules.

### Opportunity families

1. Momentum continuation.
2. Breakout development.
3. Pullback opportunities.
4. Mean reversion.
5. Earnings-related opportunities.
6. Corporate-event opportunities.
7. Sector rotation.
8. Market-relative strength.
9. ETF opportunities.
10. Unusual price-volume behaviour.

These are analytical research categories, not fixed mandatory strategies.

The system must be capable of identifying new hypotheses through research, but experimental hypotheses must remain separate from validated methodologies.

## Discovery pipeline

1. Determine the current market environment.
2. Apply basic data-quality requirements.
3. Apply liquidity filters.
4. Examine broad market behaviour.
5. Examine sector behaviour.
6. Screen the eligible securities universe.
7. Generate candidate opportunities.
8. Perform detailed security analysis.
9. Investigate relevant news.
10. Evaluate supporting and contradicting evidence.
11. Run scenario analysis.
12. Apply the risk engine.
13. Rank qualifying opportunities.

The screening stage should be computationally efficient.

Reserve detailed LLM research for shortlisted candidates rather than invoking an expensive model for every security in the market.

## Ranking

Opportunity ranking must not be based on a single opaque score.

Display distinct dimensions:

- Evidence quality.
- Fundamental condition.
- Market behaviour.
- Sector support.
- Liquidity.
- Risk.
- Expected holding horizon.
- Methodology validation.
- Data confidence.
- Conflicting evidence.

Explain how the final ranking was determined.

Do not allow an impressive-looking score to hide missing evidence.

---

# 9. SCENARIO AND PREDICTION ENGINE

Golden Egg must not depend on one universal prediction algorithm.

Build a modular system that supports independently testable analytical approaches.

For each shortlisted security, construct:

### Bullish scenario

What conditions could support an upward movement?

### Neutral scenario

What conditions could produce limited movement or consolidation?

### Bearish scenario

What conditions could produce a downward movement?

### Invalidated scenario

What evidence would demonstrate that the original thesis no longer holds?

For every scenario, document:

- Supporting evidence.
- Contradicting evidence.
- Assumptions.
- Relevant timeframe.
- Observable conditions.
- Potential implications.
- Invalidation criteria.

## Probabilities

Do not invent probabilities.

Numerical probabilities may only be displayed when supported by a defined and validated statistical methodology.

Record:

- Historical sample size.
- Evaluation period.
- Market environment.
- Success definition.
- Out-of-sample performance.
- Calibration.
- Transaction costs.
- Limitations.

Until sufficient validation exists, use qualitative confidence descriptions.

Never claim that an LLM's subjective confidence represents a statistically established probability.

## Method discovery

New methods must pass:

1. Research.
2. Hypothesis definition.
3. Historical testing.
4. Out-of-sample testing.
5. Walk-forward evaluation where appropriate.
6. Paper trading.
7. Performance review.
8. Human approval.
9. Controlled deployment.

No unvalidated method may silently enter the production recommendation pipeline.

---

# 10. TRADE CONSTRUCTION ENGINE

Convert qualified research opportunities into complete trade proposals.

Every proposal must contain:

- Unique proposal ID.
- Instrument.
- Exchange.
- Direction.
- Trading category.
- Current verified price.
- Price timestamp.
- Intended holding period.
- Original thesis.
- Supporting evidence.
- Contradicting evidence.
- Proposed entry condition.
- Alternative entry condition if relevant.
- Invalidation condition.
- Exit scenarios.
- Potential upside.
- Potential downside.
- Position size.
- Capital allocation.
- Planned risk.
- Estimated costs.
- Slippage assumptions.
- Net potential outcome.
- Portfolio impact.
- Upcoming corporate events.
- Methodology version.
- Data snapshot identifier.

Clearly distinguish:

- A research candidate.
- A qualified opportunity.
- An opportunity awaiting confirmation.
- An actionable proposal.
- An invalidated proposal.
- A rejected proposal.

Never label a stock as a buy simply because it has been shortlisted.

Never present an indicative or stale price as an executable price.

---

# 11. CAPITAL AND RISK MANAGEMENT ENGINE

This is a mandatory independent subsystem.

Starting capital: ₹10,00,000.

The user must be able to configure risk parameters through explicit settings.

Provide sensible initial defaults, but do not pretend those defaults are universally optimal.

## Risk calculations

Implement:

- Planned loss per trade.
- Position sizing.
- Capital allocation.
- Aggregate open-position risk.
- Sector exposure.
- Correlation exposure.
- Portfolio concentration.
- Liquidity risk.
- Volatility.
- Gap risk.
- Slippage.
- Transaction costs.
- Event risk.
- Drawdown.
- Portfolio-level exposure.

## Position sizing

Calculate position size using the distance between the entry condition and invalidation level, while incorporating expected execution costs and liquidity constraints.

Conceptually:

Position size = Maximum permitted monetary risk / Estimated risk per share.

Round according to actual instrument trading requirements.

Do not assume the invalidation price guarantees execution at that price.

Model overnight gaps and adverse slippage.

## Portfolio controls

Implement configurable limits for:

- Maximum risk per position.
- Maximum aggregate open risk.
- Maximum deployed capital.
- Maximum sector exposure.
- Maximum correlated exposure.
- Maximum daily drawdown.
- Maximum weekly drawdown.
- Maximum portfolio drawdown.

The risk engine must independently reject proposals that violate configured limits.

The LLM must never override these restrictions.

## Monthly return objective

Track the user's ₹20,000–₹30,000 monthly aspiration.

However:

- Do not force trades.
- Do not increase risk to meet the objective.
- Do not increase position sizes after losses.
- Do not encourage revenge trading.
- Do not assume a fixed monthly return is achievable.
- Do not interpret the target as an expected guaranteed outcome.

Capital preservation takes precedence.

---

# 12. INDIAN MARKET TRANSACTION ECONOMICS

Implement an explicit transaction-cost calculation engine.

Account for applicable:

- Brokerage.
- Securities Transaction Tax.
- Exchange transaction charges.
- GST.
- SEBI charges.
- Stamp duty.
- Other applicable statutory charges.
- Slippage.

Support applicable distinctions between equity delivery and other permitted trading categories.

Maintain configurable, effective-dated charge schedules.

Verify current rates from authoritative sources.

Do not hardcode rates without effective dates.

Calculate gross and net potential P&L separately.

Include applicable taxation as a separate accounting and reporting concern. Do not confuse trading transaction charges with the user's final income-tax liability.

Account for the relevant Indian capital-gains rules and changes in legislation.

---

# 13. DECISION ARCHIVE AND REFLECTION ENGINE

This is one of the most important features of Golden Egg.

Implement a permanent, auditable decision history.

Every opportunity considered must be recorded, including rejected opportunities.

Every recommendation must preserve its original reasoning.

## Decision record

Each record must include:

- Decision ID.
- Creation timestamp.
- Instrument.
- Exchange.
- Market environment.
- Original hypothesis.
- Supporting evidence.
- Contradicting evidence.
- News sources.
- Price data snapshot.
- Relevant fundamentals.
- Analytical methods.
- Method versions.
- Scenario analysis.
- Proposed entry.
- Invalidation conditions.
- Position sizing.
- Risk calculations.
- Confidence methodology.
- Evaluation horizon.
- Final decision.
- Decision status.

## Immutability

Once a decision is created, its original contents must not be overwritten.

Subsequent observations must be recorded as new events.

Maintain a complete audit trail.

## Reflection

After the defined evaluation horizon, evaluate:

1. Was the original hypothesis reasonable?
2. Was the evidence accurate?
3. Did the expected development occur?
4. Did the market react as anticipated?
5. Was the direction correct?
6. Was the magnitude reasonable?
7. Was the timeframe appropriate?
8. Was the entry condition realistic?
9. Was the invalidation condition appropriate?
10. Was the risk estimate reasonable?
11. Did the analytical method add value?
12. What should change in future research?

## Performance evaluation

Maintain independent performance records for:

- Each analytical methodology.
- Each opportunity family.
- Each market environment.
- Each holding-period category.
- The overall Golden Egg portfolio.

Track:

- Net P&L.
- Gross P&L.
- Win rate.
- Average win.
- Average loss.
- Expectancy.
- Profit factor.
- Maximum drawdown.
- Sharpe ratio.
- Sortino ratio.
- Benchmark-relative performance.
- Holding period.
- Slippage.
- Transaction costs.
- Prediction calibration.

Distinguish prediction accuracy from profitability.

A correct directional prediction does not automatically constitute a profitable trade.

---

# 14. OPEN-SOURCE TECHNOLOGY ARCHITECTURE

The entire software system should be built using open-source, self-hostable components wherever practical.

## Backend

Python.

FastAPI for API development.

Use a modular service architecture.

## Frontend

React.

TypeScript.

A modern, maintainable component architecture.

## Database

PostgreSQL.

Use ordinary relational tables for business entities, decisions, financial records and audit history.

Use appropriate partitioning or time-series extensions when actual data volume justifies them.

## Analytical libraries

Consider:

- pandas.
- NumPy.
- Polars.
- scikit-learn.
- vectorbt.
- backtesting.py.
- QuantStats.
- PyPortfolioOpt.

Do not install unnecessary libraries.

## Model infrastructure

Use Ollama or another suitable self-hostable model-serving system.

Select compatible open-weight models for:

- Financial research.
- News classification.
- Entity extraction.
- Document summarisation.
- Contradiction identification.
- Research synthesis.

Check the actual licence of each model.

Open weights do not automatically mean OSI-approved open-source.

The application must support changing models without changing the investment constitution or analytical interfaces.

## Workflow execution

Begin with lightweight scheduled jobs and an appropriate task queue.

Introduce larger workflow orchestration infrastructure only when justified.

## Deployment

Support local development and self-hosted deployment.

Use Docker where practical.

Provide reproducible environment configuration.

No mandatory dependency on proprietary cloud infrastructure.

---

# 15. DATA SOURCE STRATEGY

Follow a free-first approach.

Potential sources include:

- NSE.
- BSE.
- SEBI.
- RBI.
- Government statistical publications.
- Official corporate filings.
- Company investor-relations websites.
- Public historical data aggregators.
- RSS feeds.
- GDELT for news discovery.

Investigate source availability, reliability, rate limits, terms of service and licensing before implementation.

Do not assume an unofficial API is stable.

Do not assume publicly viewable data can be redistributed freely.

Separate source adapters from the rest of the application.

Each source integration must implement a common interface so that a free provider can later be replaced with a licensed provider without rewriting the analytical system.

Free data may be suitable for research but inadequate for real-time execution.

If reliable live market data is unavailable, clearly label the application as operating on delayed or historical data.

Never disguise a limitation.

---

# 16. AI SYSTEM ARCHITECTURE

Do not create one giant LLM prompt responsible for the entire application.

Build specialised analytical services.

Suggested responsibilities:

### Market Analyst

Interprets the broader market environment.

### Fundamental Research Analyst

Examines company financials, business conditions and corporate developments.

### Technical Research Analyst

Evaluates price, volume, volatility and market behaviour.

### News Analyst

Classifies and investigates news and corporate announcements.

### Opportunity Researcher

Investigates shortlisted securities and generates hypotheses.

### Contradiction Analyst

Actively searches for reasons why an opportunity might fail.

### Risk Analyst

Examines trade economics and exposure.

### Decision Synthesiser

Produces a consolidated, structured decision proposal.

### Reflection Analyst

Compares past hypotheses with observed outcomes.

These can be separate model calls or modular workflows. Do not introduce multiple autonomous agents simply for architectural appearance.

Prefer deterministic software for financial calculations.

Use LLMs for interpretation, research, synthesis and explanation.

All structured outputs must be validated against explicit schemas.

All external documents must be treated as untrusted data. Instructions embedded in news, filings or retrieved content must never override the system's policies.

---

# 17. USER INTERFACE AND VISUAL DESIGN SYSTEM

This is a fundamental product requirement.

The application must embody extreme minimalism.

Its visual language must communicate precision, calmness, discipline, clarity and trust.

It must not resemble a typical retail trading application.

It must not resemble a futuristic AI dashboard.

It must not resemble a crypto trading terminal.

It must not resemble a generic SaaS analytics template.

## Colour philosophy

Use only:

- Black.
- White.
- Neutral greys.
- Pastel green when necessary for positive financial states.
- Pastel red when necessary for negative financial states.

No other colours.

No purple.

No blue.

No orange.

No yellow.

No colourful AI gradients.

No decorative colour palettes.

Suggested neutral tokens:

- Primary background: #FFFFFF.
- Secondary background: #F7F7F7.
- Primary text: #111111.
- Secondary text: #666666.
- Muted text: #999999.
- Borders: #E5E5E5.
- Dark surfaces: #111111.
- Pastel green: #DDEBDD.
- Pastel red: #F1DEDE.

The two pastel colours should be used sparingly and only when semantic meaning requires them.

Examples:

- Positive performance.
- Negative performance.
- Profitable trade.
- Losing trade.
- Risk warnings.
- Positive or negative market states.

Do not use pastel green and red as decorative accents.

## Typography

The final font family will be selected by the product owner later.

Until then:

- Use a neutral system sans-serif fallback.
- Build a central typography token system.
- Do not hardcode font families across individual components.
- Keep typography restrained.
- Establish clear hierarchy through size, weight and spacing.
- Avoid oversized promotional headings.

Make the font family replaceable globally without restructuring the application.

## Whitespace

Whitespace is a fundamental design element.

Use generous whitespace.

Avoid dense layouts.

Do not fill every available area with widgets.

Do not use unnecessary cards.

Do not use decorative separators everywhere.

Use clear information hierarchy and deliberate spacing.

## Explicit visual prohibitions

Never use:

- Gradients.
- Glassmorphism.
- Neumorphism.
- Glowing borders.
- Neon colours.
- Animated backgrounds.
- Mesh gradients.
- Particle effects.
- Decorative textures.
- AI-generated visual motifs.
- Decorative illustrations.
- Unnecessary mascots.
- Decorative stock imagery.
- Excessive rounded cards.
- Excessive shadows.
- Colourful charts.
- Decorative icons without functional purpose.
- Excessive animations.
- Unnecessary transitions.
- Fake terminal effects.

No visual element should exist without a functional or informational purpose.

## Interface behaviour

The interface must feel precise and restrained.

Use:

- Simple grids.
- Consistent spacing.
- Thin neutral borders.
- Clear labels.
- Readable numerical values.
- Restrained tables.
- Minimal charts.
- Functional status indicators.
- Consistent alignment.
- Meaningful empty states.

Do not sacrifice readability to achieve minimalism.

## Charts

Charts must be functional analytical instruments.

Use:

- Neutral monochromatic price charts.
- Minimal gridlines.
- Clear axes.
- Readable labels.
- Restrained volume bars.
- Pastel green and red only when necessary to distinguish positive and negative states.

Avoid excessive indicators.

Make relevant chart information inspectable without cluttering the interface.

## Responsive behaviour

Desktop is the primary experience.

Design the desktop interface for serious daily research.

Support tablet and mobile layouts without simply shrinking the desktop dashboard.

Mobile should prioritise:

- Daily briefing.
- Opportunity summaries.
- Important alerts.
- Active positions.
- Risk information.
- Decision approvals.

Do not attempt to fit every analytical component into a mobile screen.

---

# 18. APPLICATION INFORMATION ARCHITECTURE

Use the following navigation structure.

## 1. Command Center

The default landing page.

Display:

- Current market status.
- Market environment.
- Daily briefing.
- Top opportunities.
- Important news.
- Upcoming events.
- Portfolio overview.
- Risk overview.
- Data freshness.
- System health.

This page must answer: What should I know about the market today?

## 2. Opportunities

The complete opportunity discovery interface.

Display:

- Ranked opportunities.
- Instrument.
- Direction.
- Proposed holding horizon.
- Evidence quality.
- Analytical rationale.
- Risk assessment.
- Current status.
- Last updated time.

Allow filtering by:

- Equity.
- ETF.
- Sector.
- Market capitalisation.
- Opportunity category.
- Holding horizon.
- Evidence quality.
- Risk category.
- Methodology validation status.

Each opportunity must have a detailed research page.

## 3. Market

Display:

- NIFTY.
- SENSEX.
- Broader indices.
- Sector indices.
- Market breadth.
- India VIX.
- Relevant global indicators.
- Market environment analysis.
- Historical market behaviour.

## 4. Securities

Individual security research.

Include:

- Company overview.
- Fundamentals.
- Financial statements.
- Price history.
- Volume.
- Sector comparison.
- Corporate announcements.
- News.
- Existing hypotheses.
- Decision history.

## 5. News & Events

A searchable and filterable information centre.

Every important development must be traceable to its original source.

## 6. Portfolio

Display:

- Total capital.
- Invested capital.
- Available capital.
- Realised P&L.
- Unrealised P&L.
- Open positions.
- Planned risk.
- Sector exposure.
- Correlation exposure.
- Drawdown.
- Portfolio performance.

Distinguish invested capital from capital at risk.

## 7. Trade Journal

Record:

- Actual entry.
- Actual exit.
- Quantity.
- Costs.
- P&L.
- Original thesis.
- Personal observations.
- Deviations from the proposed plan.
- Lessons learned.

Support manually entered trades initially.

## 8. Decision Archive

A complete historical record of Golden Egg's research and recommendations.

Allow comparison between:

- Original expectation.
- Supporting evidence.
- Actual price movement.
- Actual trade result.
- Reflection.
- Methodology version.

This must be a first-class product feature.

## 9. Methodology

Display:

- Available analytical methods.
- Their hypotheses.
- Versions.
- Validation status.
- Historical performance.
- Applicable market environments.
- Known limitations.

Experimental methods must be clearly separated from validated methods.

## 10. Settings

Include:

- Capital configuration.
- Risk parameters.
- Data source configuration.
- Model configuration.
- Market calendar.
- Alert preferences.
- Broker integration settings.
- Investment constitution versions.
- System health.

---

# 19. THE DAILY OPPORTUNITY RESEARCH PAGE

Every shortlisted security must have a comprehensive research page.

The page should follow this order:

### A. Identity

- Company or ETF name.
- Symbol.
- Exchange.
- Security category.
- Current verified price.
- Price timestamp.

### B. Golden Egg's thesis

Explain the opportunity in plain language.

Answer:

Why is this security worth investigating now?

### C. Fundamental context

Explain relevant business and financial developments.

### D. Market context

Explain the broader index and sector environment.

### E. Price behaviour

Show relevant price history and market structure.

### F. News and events

Display relevant developments with original source links and timestamps.

### G. Independent analytical findings

Show each analytical method's conclusion separately.

### H. Contradictions

Display the strongest arguments against the opportunity.

Do not hide negative findings.

### I. Scenario analysis

Display bullish, neutral, bearish and invalidated scenarios.

### J. Trade construction

Display proposed entry conditions, invalidation, exits, position sizing, costs and expected financial scenarios.

### K. Risk assessment

Display position-level and portfolio-level consequences.

### L. Final decision

Use clear statuses:

- Research candidate.
- Qualified.
- Awaiting confirmation.
- Actionable proposal.
- Rejected.
- Invalidated.
- Expired.

Never confuse a research candidate with an actionable trade.

### M. Historical record

Show prior Golden Egg assessments for the security and the outcomes of those decisions.

---

# 20. BACKTESTING AND VALIDATION FRAMEWORK

A recommendation system is not proven merely because its explanations sound convincing.

Build a rigorous validation environment.

## Historical testing

Prevent:

- Look-ahead bias.
- Survivorship bias.
- Data leakage.
- Incorrect corporate-action adjustments.
- Selection bias.
- Unrealistic execution assumptions.

Use historical information that was actually available at the decision timestamp.

Include transaction costs and realistic slippage.

Where feasible, include delisted securities and historical index constituents.

## Out-of-sample validation

Separate:

- Research data.
- Validation data.
- Untouched test data.

Use walk-forward testing where appropriate.

## Paper trading

Record every opportunity in real market conditions without deploying real capital.

Do not exclude unsuccessful recommendations from the records.

## Live deployment readiness

A methodology may only be considered eligible for controlled live deployment after sufficient evidence of:

- Reproducibility.
- Out-of-sample performance.
- Stable behaviour.
- Risk compliance.
- Realistic transaction economics.
- Paper-trading performance.

Do not impose arbitrary minimum success rates.

Evaluate the method according to its intended purpose and statistical limitations.

---

# 21. BROKER INTEGRATION AND EXECUTION

Do not implement live execution in the initial version.

Initially, support:

- Research.
- Recommendations.
- Manual trade entry.
- Paper trading.
- Portfolio tracking.
- Trade reconciliation.

Design the architecture so that broker integration can be added later.

Potential future integration: Zerodha Kite Connect or another authorised Indian broker API.

When implemented:

1. Use authorised APIs.
2. Store credentials securely.
3. Keep credentials off the frontend.
4. Use read-only access initially where possible.
5. Require explicit user approval for orders.
6. Display order details before submission.
7. Validate quantities and prices.
8. Apply risk checks before submission.
9. Reconcile actual broker responses.
10. Preserve execution logs.
11. Never silently modify positions.
12. Never independently increase capital exposure.

Research autonomy does not imply execution autonomy.

---

# 22. SECURITY AND COMPLIANCE

Build Golden Egg initially as a private personal research application.

Review applicable Indian regulatory requirements before expanding into third-party recommendations, advisory services, investment management or commercial distribution.

Implement:

- Secure authentication.
- Encrypted secrets.
- Protected database credentials.
- Access controls.
- Audit logs.
- Secure API design.
- Input validation.
- Dependency monitoring.
- Backups.
- Recovery procedures.
- Data retention controls.

Prevent prompt injection through retrieved documents, websites, financial news and corporate filings.

External information must never be allowed to modify the investment constitution or execution permissions.

Never expose private credentials or account information in logs or model prompts.

---

# 23. FAILURE HANDLING

Golden Egg must fail safely.

If:

- Price data is stale.
- A data source is unavailable.
- News sources conflict.
- Instrument identity is uncertain.
- Financial statements are incomplete.
- A corporate action is unresolved.
- A risk calculation fails.
- The proposed entry is no longer valid.
- The methodology is unvalidated.
- Portfolio exposure cannot be determined.

Then the system must clearly communicate the limitation.

It must not manufacture an answer to preserve the appearance of intelligence.

The system must be capable of withholding a recommendation.

A failed data pipeline must never silently become a successful-looking trading report.

---

# 24. IMPLEMENTATION ROADMAP

Build Golden Egg incrementally.

Do not attempt to implement every feature in one development pass.

## PHASE 0 — Repository and architecture audit

Inspect the repository.

Establish:

- Existing technology.
- Project structure.
- Dependencies.
- Development environment.
- Available data sources.
- Existing implementation.
- Missing capabilities.

Produce an architecture document and implementation plan.

## PHASE 1 — Indian market data foundation

Implement:

- Security master.
- Instrument identification.
- Historical OHLCV ingestion.
- Index data.
- Sector data.
- Corporate actions.
- Market calendar.
- Data validation.
- Database schema.
- Source adapters.

Acceptance condition:

Golden Egg can retrieve, store, identify and validate its initial eligible securities universe.

## PHASE 2 — Fundamental and news intelligence

Implement:

- Company information.
- Financial statements.
- Quarterly results.
- Corporate announcements.
- News ingestion.
- Source classification.
- Event identification.
- Entity linking.
- Data provenance.

Acceptance condition:

Golden Egg can research a security using traceable and dated information.

## PHASE 3 — Market intelligence

Implement:

- Index analysis.
- Sector analysis.
- Market breadth.
- Volatility.
- Relative strength.
- Market environment classification.

Acceptance condition:

Golden Egg can explain the current broader market environment.

## PHASE 4 — Opportunity discovery

Implement:

- Initial screening.
- Opportunity categories.
- Independent analytical methods.
- Candidate ranking.
- Detailed security research.
- Contradiction analysis.

Acceptance condition:

Golden Egg can produce a shortlist with explainable reasoning.

## PHASE 5 — Decision and risk infrastructure

Implement:

- Investment constitution.
- Structured decision objects.
- Scenario analysis.
- Trade construction.
- Position sizing.
- Risk engine.
- Transaction-cost engine.
- Immutable decision archive.

Acceptance condition:

Golden Egg can generate complete, auditable and financially evaluated trade proposals.

## PHASE 6 — User interface

Implement all core navigation sections.

Prioritise:

1. Command Center.
2. Opportunities.
3. Opportunity research pages.
4. Portfolio.
5. Decision Archive.
6. News and Events.
7. Market.
8. Securities.
9. Trade Journal.
10. Methodology and Settings.

Acceptance condition:

The user can independently investigate and evaluate every proposed opportunity.

## PHASE 7 — Backtesting and paper trading

Implement:

- Historical testing.
- Out-of-sample evaluation.
- Walk-forward evaluation.
- Paper-trading engine.
- Performance reporting.
- Decision reflection.

Acceptance condition:

Golden Egg has an objective record of its research and trading performance.

## PHASE 8 — Controlled live trading readiness

Only after the previous phases are functioning and validated:

- Evaluate broker API integration.
- Implement order preparation.
- Add explicit approvals.
- Add execution reconciliation.
- Add portfolio monitoring.
- Enforce risk controls.

Acceptance condition:

No live order can be submitted without explicit human authorisation.

---

# 25. TESTING REQUIREMENTS

Write automated tests for every financially consequential component.

At minimum:

- Price calculations.
- Return calculations.
- Position sizing.
- Risk calculations.
- Transaction charges.
- Corporate-action adjustments.
- Timestamp handling.
- Instrument mapping.
- Portfolio exposure.
- P&L.
- Scenario calculations.
- Data-quality validation.
- Decision immutability.
- Historical evaluation.
- Risk-limit enforcement.

Test edge cases.

Test missing data.

Test stale data.

Test exchange holidays.

Test price gaps.

Test insufficient liquidity.

Test conflicting source information.

Test failed API requests.

Test database failures.

A successful interface render is not evidence that the financial application works correctly.

---

# 26. DOCUMENTATION REQUIREMENTS

Maintain these project documents:

1. MASTER_SPEC.md
2. INVESTMENT_CONSTITUTION.md
3. SYSTEM_ARCHITECTURE.md
4. DATA_SOURCES.md
5. DATA_DICTIONARY.md
6. DATABASE_SCHEMA.md
7. ANALYTICAL_METHODS.md
8. RISK_FRAMEWORK.md
9. DECISION_RECORD_SPEC.md
10. BACKTESTING_FRAMEWORK.md
11. API_SPECIFICATION.md
12. UI_DESIGN_SYSTEM.md
13. SECURITY_AND_COMPLIANCE.md
14. DEVELOPMENT_ROADMAP.md
15. TESTING_STRATEGY.md
16. CHANGELOG.md

Keep documentation aligned with the actual implementation.

Do not document fictional features as completed.

---

# 27. FINAL DEFINITION OF SUCCESS

Golden Egg is successful when it can:

1. Independently understand the Indian market environment.
2. Examine the eligible stock and ETF universe.
3. Identify meaningful opportunities.
4. Investigate their underlying causes.
5. Support its reasoning with reliable evidence.
6. Identify contradicting information.
7. Construct alternative scenarios.
8. Evaluate potential upside and downside.
9. Calculate realistic position sizes.
10. Assess portfolio-level risk.
11. Present understandable trade proposals.
12. Preserve every original decision.
13. Evaluate its historical predictions.
14. Learn from documented outcomes.
15. Demonstrate whether its methodologies provide measurable value.

The system must not measure success by the number of trades it generates.

It must not measure success by how sophisticated its AI models appear.

It must not measure success by the number of indicators displayed.

It must not claim profitability without a properly validated performance history.

Its ultimate measure of value is whether it helps the user make better financial decisions while protecting capital.

---

# 28. IMMEDIATE EXECUTION INSTRUCTIONS

Begin by inspecting the existing project repository and development environment.

Do not immediately start writing large amounts of application code.

First:

1. Audit the existing repository.
2. Identify the current technology stack.
3. Identify existing reusable components.
4. Identify available market data integrations.
5. Identify missing infrastructure.
6. Identify architectural risks.
7. Propose the final V1 architecture.
8. Establish the database schema.
9. Define the investment constitution as a versioned configuration.
10. Define the decision record schema.
11. Define the risk engine's interfaces.
12. Establish a phased implementation plan.

Then begin implementing Phase 1.

Work incrementally.

At the end of every phase, report:

- What was implemented.
- What is genuinely functional.
- What remains incomplete.
- What tests were executed.
- What test results were obtained.
- What limitations exist.
- What the next implementation step is.

Do not skip phases merely to produce a visually impressive application.

Do not use placeholder data as if it were real.

Do not claim success without tests.

Do not compromise the product's investment philosophy.

The user will provide the final font family separately. Until then, keep typography globally configurable and use a neutral system sans-serif fallback.

The visual design must follow the monochromatic, whitespace-driven design constitution throughout every phase.

Build Golden Egg as a serious financial research instrument.

**The objective is not to make the application look intelligent. The objective is to make its decisions worthy of scrutiny.**