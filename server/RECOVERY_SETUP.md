# Password recovery

Set these values in the server's environment or existing `.env` file. Keep SMTP credentials private.

```dotenv
APP_URL=http://localhost:5173
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-smtp-user
SMTP_PASS=your-smtp-password
MAIL_FROM=HIREVIA <no-reply@example.com>
```

Use the public HTTPS URL for `APP_URL` in production. HTTP is accepted only for loopback development. Port 465 uses implicit TLS. Remote SMTP connections on other ports require STARTTLS. For a local mail catcher, use its loopback host and port and omit both SMTP credentials.

Restart the server after changing configuration. The link opens the frontend at `APP_URL`, so deploy the client there and ensure it can reach `/api`.

Reset links expire after 20 minutes and can be used once. A successful reset invalidates existing sessions. The request response is the same whether or not the email belongs to an account. No email is sent when recovery is unconfigured.

Run the local automated checks with `node --test test/passwordRecovery.test.js`. These use a mock mail transport and do not send email.
