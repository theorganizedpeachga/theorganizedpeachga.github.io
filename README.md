# Peach traffic pilot (private, sample only)

This separate web app does not open or import the existing Peach planner. The single fixed sample route is between two public landmarks. The server has no fields for a home address, appointment title, health information, or bills. No real route should be added using a Google Maps Demo Key.

## Prepare locally
1. Run `npm ci` and `npm test`.
2. Sign Wrangler in to the authorized Cloudflare account. Do not start a paid plan for this pilot.
3. Publish the Worker with `npm run deploy`. Until secrets are set, traffic and push are unavailable. Share the URL and pilot passphrase only with the intended tester.
4. Set these in Cloudflare Worker encrypted secrets, never in source files, chat, notes, or screenshots: GOOGLE_ROUTES_KEY, PILOT_CODE (new random value, at least 32 characters), VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (a monitored mailto address). Generate the VAPID pair separately using your local web-push CLI. The application public VAPID key is sent to the enrolled browser; the VAPID private key and Google routing key are never sent to browsers.
5. On iPhone, add the separate pilot link to Home Screen and open that icon. Enter the pilot code and allow notifications through the button. Pick a sample arrival 10–120 minutes ahead. Verify a real Google response, then lock the screen and confirm a notification is actually delivered. Do not declare the pilot live until those checks pass.

The service watches one test at a time, rechecks only while that test is active (about every five minutes), limits routing requests below the demo quota, and sends at most one earlier-leave notice and one leave-now notice. Stopping the test deletes the watcher and push subscription from the server; otherwise they are deleted by the arrival time. Only the quota counter persists. Timings are estimates, not emergency alerts. Google demo credentials are for prototypes, not production. None of this is a production multi-user architecture.
