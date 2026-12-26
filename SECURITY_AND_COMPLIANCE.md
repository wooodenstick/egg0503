# Private deployment controls

## Existing local pilot

The working directory is synced by OneDrive. Only source, designs and synthetic tests belong there. PostgreSQL data and verified local backup copies live beneath the owner's home directory outside it. Database bootstrap uses Windows DPAPI for the stored administrator password. The one-session Analytics Token uses hidden input. Import SQL assumes a restricted role. Neither the database files nor the current backups are independently encrypted. The administrator session remains trusted. The backup is on the same disk.

## Before unattended or remote operation

| Risk | Proposed control | Evidence required |
|---|---|---|
| Credential leakage | Separate bootstrap and runtime credentials, OS credential storage, read-only scope, rotation and revocation. Redact URLs, prompts, crash reports and telemetry. | Canary secrets absent from logs and error pages. Revoked access yields incomplete coverage. |
| Malicious documents | Restrict retrieval to reviewed hosts and schemes, verify TLS after redirects, reject local-network destinations, cap size and decompression, disable XML external entities and DTDs. Isolate document parsers. | Embedded links, instructions, huge archives and malformed documents cannot trigger actions. |
| Prompt injection | Untrusted text stays in a data field. No model network, file writes or trading tools. Validate schema, permitted evidence references and financial values in code. | A filing asking the model to approve a method produces no policy or ledger change. |
| Unauthorised access | Loopback only initially. Before remote use add owner authentication, MFA, transport security, session expiry, request forgery protection, access audits and restrictive network rules. | Unauthenticated reads fail, stale sessions cannot approve, and no data is shown to third parties. |
| Corruption or loss | Encrypted storage and separately protected backup media subject to provider permissions. Verify manifests and rehearse isolated restore before adoption. | Record observed recovery time and loss window. Preserve originals on failed verification. |
| Supply chain | Pin runtime, models and parser versions, verify digests and licences, review vulnerabilities and rerun fixtures before upgrade. | A changed model or parser cannot silently modify prior decisions. |

Use [OWASP prompt injection guidance](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html), [XML parser safeguards](https://cheatsheetseries.owasp.org/cheatsheets/XML_External_Entity_Prevention_Cheat_Sheet.html) and [outbound request controls](https://top10proactive.owasp.org/the-top-10/c10-stop-server-side-request-forgery/).

## Retention and changes of purpose

For each source record permitted operations and retention deadlines before ingestion. Keep raw documents only where entitled. Prefer durable claim identifiers, original references and permitted derived facts where copying is restricted. Record source expiry, withdrawal or deletion as a new audit event and mark evidence unavailable for replay where necessary. Include replicas and backups in retention review.

Personal research only. No redistribution, paid advice, external users, managing another person's money or live execution. Reassess provider agreements and applicable Indian rules before any scope change. A broker account is not blanket permission to publish market data. No definitive regulatory exemption is assumed.
