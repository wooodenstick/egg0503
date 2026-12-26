# Decision archive design

The [schema](design/decision.schema.json) specifies the envelope for a decision. It is a prototype. It cannot authorise a trade. [Contract examples](design/check_contract.py) exercise required fields with synthetic references, using Python 3.11 and jsonschema 4.26.0.

## Lifecycle

| State | Required interpretation |
|---|---|
| Candidate | Observable hypothesis worth investigating. Evidence can be incomplete. |
| Qualified | A reviewer can reproduce the observation, explanation and evidence. Economics and confirmation remain separate gates. |
| Awaiting | A specific confirmation, input or timing condition is pending. Explain which condition and deadline. |
| Actionable | All five stages, evidence quality, owner-approved methodology, independent risk and fresh confirmation pass at this time. Human decision remains separate. |
| Rejected | Explain why it failed and retain evidence and evaluation horizon. |
| Invalidated | A price, time or thesis condition failed. Identify the new observation. |
| Expired | The permitted time window elapsed. A later opportunity starts a new assessment. |

Append events rather than updating prior assessments. A status change references a previous decision and an event timestamp. A material revision creates a new decision with a parent, new evidence, explicit comparison, new risk report and unchanged root budget. Preserve the earlier horizon even if the position closes. Never revive a terminal record in place.

## Checks beyond schema validation

- Resolve all cited IDs against the frozen snapshot, dated listing and rights register. Verify distinct evidence families and the strongest counterargument search, including the query and empty results. A misleading or missing objection cannot be covered by a generic string.
- Verify publication and first receipt at or before cutoff, cutoff at or before creation, and current time before expiry. Recompute session, identity, source health, method suspension and confirmation at read time. Do not change the historical label when current eligibility lapses.
- Validate method approval events against the owner and exact method version. Validate that the stricter unknown-catalyst policy exists and passes. Compare scenario, exposure and economics digests with the current inputs. A forged PASS string or reference cannot satisfy this gate.
- The plan contains venue, direction, entry and expiry rules, holding horizon, exit scenarios, three invalidation tests, size, cost schedule, available cash and portfolio impact. Each scenario has conditions, assumptions, evidence, implications and failure conditions. Bull, neutral, bear and invalidated scenarios are independent of probability claims.
- Prevent cycles, duplicate event submission, concurrent revisions from an obsolete head, changed budget lineage and identical evidence passed off as new. Commit the decision, references and audit event atomically. Maintain separate current eligibility and historical replay views.
- Attach outcome reviews at the original horizon for all decisions. Keep actual owner fills, paper outcomes and hypothetical counterfactuals separate. A missing fill or outcome remains unknown. Compare performance on common timestamps and comparable exposure.
