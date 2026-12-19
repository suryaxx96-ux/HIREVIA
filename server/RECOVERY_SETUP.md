# Password recovery email

Password reset messages use the same mail provider and sender configuration as account verification. Follow [EMAIL_VERIFICATION_SETUP.md](./EMAIL_VERIFICATION_SETUP.md) to configure Gmail SMTP or Resend in Render.

Reset links expire after 20 minutes and can be used once. A successful reset invalidates existing sessions. The request response is the same whether or not the email belongs to an account.
