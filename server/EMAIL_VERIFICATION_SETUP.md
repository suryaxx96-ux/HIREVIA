# HIREVIA transactional email

Email verification and password recovery use the mail provider selected by `MAIL_PROVIDER`.

## Render Free: Brevo API

Render Free blocks outbound SMTP on ports 25, 465, and 587. Use Brevo's HTTPS API instead of Gmail SMTP.

1. In Brevo, create an API key.
2. Add a sender using the Gmail address you control and verify it with the code Brevo emails to that inbox.
3. In Render **HIREVIA → Environment**, set:

```dotenv
MAIL_PROVIDER=brevo
BREVO_API_KEY=your-brevo-api-key
MAIL_FROM=HIREVIA <your-verified-sender@gmail.com>
APP_URL=https://hirevia.devs.surf
```

Brevo sends through HTTPS, so it works with Render Free. A free Gmail sender domain cannot be authenticated with SPF/DKIM. Brevo may therefore replace the visible sender with its compliant sender domain; this is a fallback for initial testing, and messages may have lower inbox placement. For production branding and better delivery, use a domain you control and authenticate it in Brevo.

## Resend

To use Resend instead, verify a sending domain you control, publish its required DNS records, then set `MAIL_PROVIDER=resend`, `RESEND_API_KEY`, and a `MAIL_FROM` address on that verified domain. Resend's `onboarding@resend.dev` is a test sender and does not support arbitrary recipients.

## SMTP

SMTP is available only on a hosting plan that allows outbound SMTP. Set `MAIL_PROVIDER=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and `MAIL_FROM`. Render Free blocks SMTP ports 25, 465, and 587, so do not select SMTP on a Free Render web service.

For local development, set `APP_URL=http://localhost:5173`. Verification links expire after 24 hours and can be used once; password recovery links expire after 20 minutes and can be used once. Google sign-in continues to rely on Google's verified email claim.
