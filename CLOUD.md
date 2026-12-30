# Golden Egg on Vercel

The production address is https://egg0503.vercel.app. The paper edition is public and its ledger is per browser. Real holdings and positions are available only after signing in with the configured Zerodha account. The local model and local databases stay on the PC.

## Owner setup

1. Create a free Personal app at https://developers.kite.trade/ with redirect URL `https://egg0503.vercel.app/kite/callback`. Leave postback blank.
2. Add KITE_API_KEY, KITE_API_SECRET and KITE_USER_ID (the Zerodha client ID) as sensitive Production variables in the egg0503 Vercel project. Never put them into source files. Redeploy after changes.
3. Visit https://egg0503.vercel.app/#kite and sign in with Zerodha. The owner check runs before any portfolio requests. Login state lasts five minutes. The session uses a sealed, secure, HTTP-only cookie with a 30-minute maximum lifetime. Sign out on each device after use. Clearing this cookie does not revoke a broker session.
4. To disable access remove the production configuration and redeploy. Use Kite master logout to invalidate broker access. Keep the project on Hobby for personal use only.

The broker calls are the session exchange, holdings, net positions and equity margins. A missing balance leaves the funding check unresolved. All weights use reported holding prices when every eligible row has a positive price. Otherwise the entire calculation uses cost. Raw quantities, T+1 and open positions stay separate. No orders, paid market feeds, database or static IP are needed.

## Private edition

Briefing, Risk, Allocation, Thesis, Holdings and Decisions run on the production site. The encrypted journal is local to each browser. A dedicated AES-GCM key derived from the owner and application secret is delivered to the authenticated browser. Changing the app secret or user ID or losing site storage can make earlier entries inaccessible. Sign out on shared devices. A journal is a personal record, not a broker statement. Reviews are self-reported and do not activate trading methods.

Use node --experimental-strip-types --test portfolio.test.mjs kite.test.mjs to test the calculations and API guards. After the web build, python check_private.py exercises an isolated fictional portfolio at two widths.

Run node --test kite.test.mjs and npm run build:demo before deployment. The linked GitHub main branch deploys production. Verify the project and domain before using any CLI project link.
