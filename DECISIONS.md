# Remaining design questions

Working defaults adopted under the owner's general instruction to use recommendations. These are reviewable design choices. They do not establish facts about accounts, licences, holdings or personal loss tolerance.

| ID | Question | Recommended answer |
|---|---|---|
| 13 | When does research run? | Target continuous, event-aware operation on an always-on host. Start locally. Show the last successful run and missed coverage after downtime. No hosting purchase. |
| 14 | What arrives each morning? | Before the verified regular session, show coverage and cutoff in IST, risks to current holdings, material changes, candidates, counterarguments, rejections and next checks. |
| 15 | What happens at the open? | Require fresh confirmation. A historical or delayed briefing cannot trigger an actionable entry. |
| 16 | What deserves an interruption? | In-app alerts for material changes to risk, thesis or entry validity. Deduplicate and preserve history. External delivery stays off. |
| 17 | What if nothing qualifies? | Distinguish a completed search with no qualifying trades from incomplete coverage. Report affected instruments and reasons. |
| 18 | Where does coverage begin? | Start with one authorised daily equity dataset on one exchange. Expand to both exchanges and eligible ETFs after identity, liquidity, history and action checks. No assumed index membership. |
| 19 | Which directions? | Start with long-only unleveraged delivery research. Keep bearish analysis for risk and exit decisions. |
| 20 | How are holdings established? | Manual entry and reconciliation. Separate paper, hypothetical and actual ledgers. ₹10 lakh is planning capital. Actual cash and holdings start unknown. |
| 21 | Which sources? | Free-first, rights-verified feeds or authorised files. Preserve publication, receipt and correction history. No website scraping or assumed subscriptions. |
| 22 | How do we avoid hindsight? | Freeze inputs, hypothesis, horizon, benchmark, invalidation and evaluation rules before observing outcomes. Label reconstructed historical tests separately. |
| 23 | How are methods compared? | Use the same eligible universe and cutoff, realistic costs, an appropriate benchmark and cash. Track all trials, dependence, uncertainty and regime variation. |
| 24 | What happens without calibrated odds? | Use qualitative scenarios. Leave expected value unknown when inputs are unsupported. Allow ties and abstention. |
| 25 | What risk settings apply initially? | Research only. Unset limits block actionable sizing. Do not infer loss tolerance from capital. Stress gaps and costs, count realised losses against the original budget and reject revisions that evade it. |
| 26 | What is material improvement? | Require improvement after switching costs under plausible adverse assumptions. Until a method-specific threshold is validated, withhold switch recommendations. |
| 27 | What can AI control? | Interpret cited evidence and surface contradictions. Code owns arithmetic, permissions and state changes. Keep portfolio identifiers out of prompts. |
| 28 | How do we deploy? | Private single-user local development. Keep data and secrets outside the synced workspace. Require authentication, tested recovery and access controls before remote use. |
| 29 | What remains a separate decision? | Real loss limits, provider contracts, spending, broker access, remote exposure, production method approval and reinstatement require actual evidence or explicit owner action. |

## Example operating sequence

A missed overnight run produces an incomplete briefing. On restart, ingest permitted updates, record the actual receipt time and issue a new briefing. Never backdate the replacement. If a holding is affected, show the gap first. If a later observation invalidates the thesis, preserve the original and attach the new assessment.
