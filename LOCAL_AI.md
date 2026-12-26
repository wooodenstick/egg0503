# Local AI feasibility and evaluation plan

**Current lab.** A smaller CPU model now runs locally for constrained evidence prioritisation. See [v2 installation and scope](LAB_V2.md). The larger models and evaluation protocol below remain research candidates. The hardware snapshot below predates the installation.

The machine reports an Intel i5-1135G7, 8 logical processors, about 16 GB physical RAM, integrated Iris Xe graphics and roughly 133 GiB free disk. Two Windows snapshots showed about 2.5 and 1.7 GiB available RAM. This is transient capacity. Ollama and llama-server were absent from PATH. No model was installed or benchmarked. No GPU speed assumption.

## Recommended sequence

1. Establish a deterministic baseline for identifiers, timestamps, statement units, duplicates and source links. Produce a readable evidence table even if inference is unavailable.
2. First evaluate [Qwen3 1.7B](https://huggingface.co/Qwen/Qwen3-1.7B) for bounded extraction and conflicting claims. [Ollama lists a 1.4 GB artifact](https://ollama.com/library/qwen3:1.7b). File size excludes runtime, context and operating system memory. Wait for adequate headroom. Start with one local worker, short chunks and no concurrent models.
3. Compare [Qwen3 4B GGUF](https://huggingface.co/Qwen/Qwen3-4B-GGUF/tree/main) at Q4_K_M only if memory and throughput permit. Both model cards identify Apache 2.0. Verify the exact artifact, licence, quantisation, checksum and runtime version before use. These are candidates, not qualified financial analysts.
4. Use local Ollama with cloud features disabled, loopback only and no remote fallback. See [configuration](https://docs.ollama.com/faq) and [JSON schema output](https://docs.ollama.com/capabilities/structured-outputs). Model calls receive permitted excerpts and opaque evidence IDs. No trading tools, shell, secrets, account identifiers or direct network access.

## Model contract

One task per call. A returned claim needs its claim type, evidence ID, locator, literal support, subject, reporting scope, time and uncertainty. Verify references against the input set. Match quoted spans to the source. Recompute all figures deterministically and reject incorrect signs, scales and periods. Omit rights-restricted excerpts from persistent logs. Structural validity alone does not establish truth.

Run extraction before showing a directional thesis. A separate pass searches for disconfirming evidence from the same frozen snapshot plus independently retrieved opposing sources. The synthesiser must account for unresolved conflicts. Separate calls on one model do not count as independent evidence.

## Benchmark design

Build a manually reviewed, rights-cleared set of Indian filings and policy notices with deliberate hard cases. Hold out issuers and later periods. Include restatements, standalone versus consolidated, lakh versus crore, table footnotes, loss signs, missing publication times, Hindi or bilingual content, contradictory accounts, syndicated copies and instructions embedded in documents.

Compare the deterministic baseline, small model and larger candidate on identical inputs. Measure exact field accuracy, missed material reversals, unsupported claims, abstention on unknowns, evidence-span accuracy, schema failures, injection obedience, cold start, median and tail latency, peak RAM and queue time alongside PostgreSQL. Save model digest, prompt and parser versions, sampling settings and input hashes. Repeat to assess variability.

Any fabricated source, altered financial value, policy violation or ungrounded actionable claim blocks that workflow until corrected and retested. Prefer the smallest configuration demonstrating incremental value. On timeout, memory pressure or failed validation return the underlying evidence and mark interpretation unavailable. No automatic escalation to a cloud service.
