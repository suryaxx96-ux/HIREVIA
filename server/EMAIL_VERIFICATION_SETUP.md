# HIREVIA email verification

New password accounts must verify their email before signing in. Verification links expire after 24 hours and can be used once. Google sign-in continues to rely on Google's verified email claim.

Email verification uses the same SMTP settings as password recovery. Add these settings to the server `.env` file:

```dotenv
APP_URL=http://localhost:5173
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-smtp-user
SMTP_PASS=your-smtp-password
MAIL_FROM=HIREVIA <no-reply@example.com>
```

Use SMTP credentials from your email provider. Keep them private. For production, set `APP_URL` to the deployed HTTPS frontend address. Restart the server after changing environment settings.

If SMTP is unavailable during delivery, the account remains unverified and the login page offers a resend link. The resend response does not reveal whether an account exists.
