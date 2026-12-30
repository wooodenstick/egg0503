# Zerodha Kite Personal

Golden Egg uses [Zerodha's free Personal plan](https://support.zerodha.com/category/trading-and-markets/general-kite/kite-api/articles/kite-connect-api-faqs). Live and historical market feeds remain disabled.

1. Register a Personal app at [Kite Developers](https://developers.kite.trade/). Set the redirect URL to `http://127.0.0.1:8473/kite/callback`. Leave postback blank.
2. Start Golden Egg on this PC. Open [local Settings](http://127.0.0.1:8473/#kite). Enter the app key and secret only in the masked fields. Decline browser prompts to save them.
3. Sign in on Kite within five minutes. The callback checks the browser cookie and a one-time state value. Login uses [Kite's session exchange](https://kite.trade/docs/connect/v3/user/).
4. Review [holdings and open net positions](https://kite.trade/docs/connect/v3/portfolio/). Pending T+1 quantities appear separately. Holdings and positions can overlap. The app never adds them together.
5. Clear the snapshot when finished. A fresh sign-in retrieves a new snapshot. The server keeps one in-memory snapshot for up to 30 minutes. Clearing it does not log out of Kite or revoke the broker session.

Paper decisions, backtests and the public demo use fictional data. Previous imports are disconnected. Legacy ingestion checks run only with offline fixtures.
