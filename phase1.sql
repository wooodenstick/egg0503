CREATE SCHEMA IF NOT EXISTS egg;
CREATE TABLE IF NOT EXISTS egg.receipt (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 provider text NOT NULL, scope text NOT NULL, digest text NOT NULL,
 received timestamptz NOT NULL, payload bytea NOT NULL,
 UNIQUE(provider,scope,digest)
);
CREATE TABLE IF NOT EXISTS egg.listing (
 receipt bigint REFERENCES egg.receipt, provider_key text, exchange text NOT NULL,
 isin text, symbol text NOT NULL, kind text NOT NULL, details jsonb NOT NULL,
 PRIMARY KEY(receipt,provider_key)
);
CREATE TABLE IF NOT EXISTS egg.session (
 receipt bigint REFERENCES egg.receipt, exchange text, day date NOT NULL,
 opening timestamptz NOT NULL, closing timestamptz NOT NULL CHECK(closing>opening),
 PRIMARY KEY(receipt,exchange)
);
CREATE TABLE IF NOT EXISTS egg.actions (
 receipt bigint REFERENCES egg.receipt, isin text, ordinal int, event jsonb NOT NULL,
 PRIMARY KEY(receipt,isin,ordinal)
);
CREATE TABLE IF NOT EXISTS egg.daily (
 receipt bigint REFERENCES egg.receipt, master bigint, provider_key text,
 calendar bigint, exchange text, actions_receipt bigint REFERENCES egg.receipt,
 day date NOT NULL, o numeric NOT NULL, h numeric NOT NULL, l numeric NOT NULL,
 c numeric NOT NULL, volume bigint NOT NULL CHECK(volume>=0),
 quality text NOT NULL DEFAULT 'staged_unverified',
 PRIMARY KEY(receipt,provider_key,master,calendar),
 FOREIGN KEY(master,provider_key) REFERENCES egg.listing,
 FOREIGN KEY(calendar,exchange) REFERENCES egg.session,
 CHECK(l>0 AND l<=least(o,c) AND h>=greatest(o,c))
);
CREATE TABLE IF NOT EXISTS egg.issue (
 receipt bigint REFERENCES egg.receipt, row_no integer, reason text,
 PRIMARY KEY(receipt,row_no,reason)
);
-- The same price receipt can be reviewed under different action and calendar revisions.
CREATE TABLE IF NOT EXISTS egg.review (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 recorded timestamptz NOT NULL DEFAULT clock_timestamp(),
 master bigint NOT NULL, provider_key text NOT NULL,
 first_day date NOT NULL, last_day date NOT NULL CHECK(last_day>=first_day),
 prices bigint NOT NULL REFERENCES egg.receipt,
 actions bigint REFERENCES egg.receipt, profile bigint REFERENCES egg.receipt,
 sector text, flags text[] NOT NULL, checks_version integer NOT NULL,
 FOREIGN KEY(master,provider_key) REFERENCES egg.listing
);
CREATE TABLE IF NOT EXISTS egg.review_day (
 review bigint REFERENCES egg.review, day date, exchange text NOT NULL,
 timings bigint NOT NULL REFERENCES egg.receipt, holidays bigint NOT NULL REFERENCES egg.receipt,
 state text NOT NULL CHECK(state IN ('open','special','closed','unknown')),
 present boolean NOT NULL,
 PRIMARY KEY(review,day)
);
CREATE TABLE IF NOT EXISTS egg.supplement (
 review bigint REFERENCES egg.review, kind text CHECK(kind IN ('income','news')),
 receipt bigint REFERENCES egg.receipt, details jsonb NOT NULL,
 PRIMARY KEY(review,kind)
);
CREATE INDEX IF NOT EXISTS review_lookup ON egg.review(provider_key,recorded DESC);
CREATE INDEX IF NOT EXISTS listing_isin ON egg.listing(isin,exchange);
CREATE INDEX IF NOT EXISTS listing_symbol ON egg.listing(exchange,upper(symbol));
CREATE OR REPLACE VIEW egg.observations AS
SELECT r.id AS review,r.recorded,r.provider_key,r.master,r.actions,r.profile,r.sector,r.flags,
 d.day,d.exchange,d.state,d.present,b.o,b.h,b.l,b.c,b.volume,b.quality
FROM egg.review r JOIN egg.review_day d ON d.review=r.id
LEFT JOIN egg.daily b ON b.receipt=r.prices AND b.master=r.master
 AND b.provider_key=r.provider_key AND b.calendar=d.timings AND b.day=d.day;
DO $$
BEGIN
 IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='egg_importer') THEN
   CREATE ROLE egg_importer NOLOGIN;
 END IF;
END $$;
GRANT USAGE ON SCHEMA egg TO egg_importer;
GRANT SELECT,INSERT ON ALL TABLES IN SCHEMA egg TO egg_importer;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA egg TO egg_importer;
