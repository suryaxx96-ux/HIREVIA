# Google Sign-In setup

1. In Google Cloud Console, configure OAuth branding and create an OAuth client of type **Web application**.
2. Add `http://localhost:5173` as an authorized JavaScript origin for local development. Open HIREVIA at that exact origin. Add your deployed HTTPS origin for production.
3. Put the web client ID in the server's existing `.env` file:

```dotenv
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_ALLOWED_ORIGINS=http://localhost:5173
```

For production, set `GOOGLE_ALLOWED_ORIGINS` to your HTTPS frontend origin. Multiple origins may be comma-separated. Development also accepts `http://127.0.0.1:5173` on the HIREVIA server, but Google must separately authorize the origin.

Restart the server. No Google client secret is needed for this ID-token flow. If the OAuth consent screen is in testing mode, add your test accounts in Google Cloud Console.

New Google users can sign in directly. Existing password accounts must sign in first and use **Link Google account** in the dashboard with the matching Google email. HIREVIA does not automatically link accounts by email.

The server verifies Google ID tokens using Google's authentication library and the configured client ID. Run `node --test test/googleIdentity.test.js` for offline mocked checks. A real Google sign-in requires your configured client and a browser.

Google setup documentation

- https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid
- https://developers.google.com/identity/gsi/web/guides/verify-google-id-token
