# Golden Egg on Vercel

The production address is https://egg0503.vercel.app. The paper edition is public and its ledger is per browser. Real holdings and positions are available only after signing in with the configured Zerodha account. The local model and local databases stay on the PC.

## Owner setup

1. Create a free Personal app at https://developers.kite.trade/ with redirect URL `https://egg0503.vercel.app/kite/callback`. Leave postback blank.
2. Add KITE_API_KEY, KITE_API_SECRET and KITE_USER_ID (the Zerodha client ID) as sensitive Production variables in the egg0503 Vercel project. Never put them into source files. Redeploy after changes.
3. Visit https://egg0503.vercel.app/#kite and sign in with Zerodha. The owner check runs before any portfolio requests. Login state lasts five minutes. The session uses a sealed, secure, HTTP-only cookie with a 30-minute maximum lifetime. Sign out on each device after use. Clearing this cookie does not revoke a broker session.
4. To disable access remove the production configuration and redeploy. Use Kite master logout to invalidate broker access. Keep the project on Hobby for personal use only.

The only broker calls are the session exchange, holdings and net positions. No orders, paid market feeds, database or static IP are needed. The separate local launcher's callback is only for a separate local configuration. Use the production URL for normal access.

Run node --test kite.test.mjs and npm run build:demo before deployment. The linked GitHub main branch deploys production. Verify the project and domain before using any CLI project link.
