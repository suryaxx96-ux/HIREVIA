# HIREVIA transactional email

HIREVIA can send verification and password-recovery links through Resend or an SMTP provider. A free `devs.surf` subdomain cannot be verified as an email-sending domain because Devs.Surf does not allow email DNS records. For a no-domain-cost setup, use Gmail SMTP with an app password.

## Gmail SMTP on Render

Google requires 2-Step Verification before creating an app password. Create a fresh app password for HIREVIA in your Google Account's App passwords page. Never put the app password in source control, a screenshot, or chat. Store it only as the `SMTP_PASS` secret in Render.

Add or update these Render environment variables:

```dotenv
MAIL_PROVIDER=smtp
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-full-gmail-address@gmail.com
SMTP_PASS=your-new-google-app-password
MAIL_FROM=HIREVIA <your-full-gmail-address@gmail.com>
APP_URL=https://hirevia.devs.surf
```

Use the same Gmail address for `SMTP_USER` and the address inside `MAIL_FROM`. In Render, open **HIREVIA → Environment**, edit/add these values, then save and deploy the updated commit. `MAIL_PROVIDER=smtp` makes HIREVIA use SMTP even if an old `RESEND_API_KEY` value remains set.

For local development, use the same settings in `server/.env`, but use `APP_URL=http://localhost:5173`.

## Resend

To use Resend instead, verify a domain that you control in Resend, publish its required DNS records, then set `MAIL_PROVIDER=resend`, `RESEND_API_KEY`, and a `MAIL_FROM` address on that verified domain. Do not use `onboarding@resend.dev` for sending to arbitrary users; it is a test sender.

Verification links expire after 24 hours and can be used once. Password recovery links expire after 20 minutes and can be used once. Google sign-in continues to rely on Google's verified email claim.
