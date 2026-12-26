# Phase 1 pilot

For the separate synthetic workflow see the [local lab](README.md). The Check Upstox launcher now passes --research. This adds quarterly consolidated facts and first-page news counts to equity reviews when available. The income response is stored privately. No news article text is retained. Supplement time reflects the current retrieval and cannot be backdated to the selected price session. Successful requests never activate the simulation as a live system.

[Provider assessment](DATA_SOURCES.md) Â· [PostgreSQL schema](phase1.sql) Â· [Adapter](market.py)

## Private connection

After account activation, review the [current fees](https://upstox.com/brokerage-charges/) and [API policy](https://upstox.com/developer/api-documentation/api-usage-policy/). [Opening](https://www.upstox.com/open-demat-account/) is listed at â‚¹0. First-year maintenance is waived for new customers. Non-BSDA maintenance thereafter is listed at â‚¹300 plus GST. BSDA terms vary.

On [Developer Apps](https://account.upstox.com/developer/apps), choose Analytics and generate a read-only token. Follow the [provider instructions](https://upstox.com/developer/api-documentation/analytics-token/). Never send the token in chat, place it in a file or pass it on a command line. Run **Check Upstox.cmd** locally. Enter a recent completed NSE session date, confirm account access, type the exact trading symbol and check the selected key. Enter the token only at the hidden prompt. Clear the clipboard afterwards. The read-only client has no order endpoints. A successful result contains the review ID, receipt ID, observed and expected sessions and review flags. A missing candle can produce a staged review with zero observations. No investment assessment is made.

## Reproducing the pilot

Windows with PostgreSQL 16 binaries in the standard location or PG_BIN. The launcher uses the existing isolated interpreter on this machine. For another installation create a Python 3.11 virtual environment named .venv and install requirements.txt. From that environment in PowerShell:

```powershell
python run_phase1.py reference
python run_phase1.py summary
python run_phase1.py master --exchange BSE
python run_phase1.py daily --exchange NSE
$env:EGG_INTEGRATION = '1'
python -B -m unittest -v
```

Reference and summary need no account. Master and daily require an active Upstox account. Run one request sequence at a time. No scheduler or automatic retries. The local pilot starts and stops its own PostgreSQL cluster on loopback under the Windows home directory in .golden-egg/phase1. The database password is protected with Windows DPAPI. Database files are not independently encrypted. Keep this folder private. The installed PostgreSQL service is untouched. An exclusive Windows file lock serialises runs. Import transactions use a restricted role. Local backups remain on the same disk.

## Observed results and boundaries

The first [Wikidata query](https://www.wikidata.org/wiki/Wikidata:SPARQL_query_service/Copyright/en) returned 103 CC0 structured rows. It joins exchange ticker statements and company-level ISIN claims. Those claims can belong to different instruments. 16 non-IN codes failed the domestic filter. 52 NSE and 35 BSE rows with 53 distinct domestic ISINs passed syntax and checksum checks. These are unverified reference candidates only. Never substitute them for active listings.

## Offline and provider commands

Run from the environment above. Only daily, history, master and universe contact Upstox. For a dated company profile add --profile to daily or history. The profile reflects retrieval time. Use the exact provider keys from the corresponding master, not an assumed ticker. One history command accepts up to 100 keys from one exchange and up to 31 calendar days inclusive. These are pilot size limits.

```powershell
python run_phase1.py audit
python run_phase1.py backup
python run_phase1.py universe --exchange NSE
python run_phase1.py history --exchange NSE --start YYYY-MM-DD --day YYYY-MM-DD --key 'PROVIDER_KEY' --key 'INDEX_KEY'
python run_phase1.py replay --review REVIEW_ID --cutoff YYYY-MM-DDTHH:MM:SS+05:30
```

Replace uppercase placeholders. Review IDs appear in daily and history output. Replay verifies local coverage and reports flags. Audit recomputes receipt digests and counts incomplete review dates. Neither certifies provider accuracy. See [database](DATABASE_SCHEMA.md) and [field meanings](DATA_DICTIONARY.md).

Backup uses pg_dump and restores the new archive into a disposable local cluster. Only after digest checks and table counts agree is the file renamed from .pending to .dump. This is a local recovery copy, unencrypted, under ~/.golden-egg/phase1/backups. Keep it private. For recovery restore a trusted archive into an empty, separate PostgreSQL 16 cluster using pg_restore --no-owner --no-privileges --exit-on-error --single-transaction. Apply phase1.sql and rerun the audit before adopting the recovered cluster. Never restore over the working database.

## Acceptance still pending

The integration suite uses synthetic provider payloads and real PostgreSQL. Authenticated Upstox access remains untested. First validate a completed NSE equity session, then a second venue, index, ETF, sector profile, holiday, special session and a documented split. Compare against independent authorised observations. Check adjustment basis, rate handling, delayed updates, delistings, sector history, universe coverage and freshness before advancing. No automatic eligibility or trading decisions.
