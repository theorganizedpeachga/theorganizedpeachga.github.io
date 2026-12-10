# Peach traffic pilot (private, sample only)

This separate web app does not open or import the existing Peach planner. The single fixed sample route is between two public landmarks. The server has no fields for a home address, appointment title, health information, or bills. No real route should be added using a Google Maps Demo Key.

## Prepare locally
1. Run `npm ci` and `npm test`.
2. Sign Wrangler in to the authorized Cloudflare account. Do not start a paid plan for this pilot.
3. Publish the Worker with `npm run deploy`. Until secrets are set, traffic and push are unavailable. Share the URL and pilot passphrase only with the intended tester.
4. Set two encrypted Worker secrets (Settings → Variables and Secrets → Add → Secret): GOOGLE_ROUTES_KEY and PILOT_CODE (a new random value of at least 32 characters). Don’t put either in code, chat, notes, screenshots, or build variables. The pilot creates its notification signing key inside its private storage automatically and never returns its private half. Set the Google key from your own device, not in a shared browser if private input is unavailable.
5. On iPhone, add the separate pilot link to Home Screen and open that icon. Enter the pilot code and allow notifications through the button. Pick a sample arrival 10–120 minutes ahead. Verify a real Google response, then lock the screen and confirm a notification is actually delivered. Do not declare the pilot live until those checks pass.

The service watches one test at a time, rechecks only while that test is active (about every five minutes), limits routing requests below the demo quota, and sends at most one earlier-leave notice and one leave-now notice. Stopping the test deletes the watcher and push subscription from the server; otherwise they are deleted by the arrival time. Only the quota counter persists. Timings are estimates, not emergency alerts. Google demo credentials are for prototypes, not production. None of this is a production multi-user architecture.
