import { useEffect, useState } from "react";

export default function EmailVerification({ token, onBack }) {
  const [state, setState] = useState({ loading: true, message: "Verifying your email…", success: false });
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const [resendError, setResendError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function verify() {
      try {
        const response = await fetch("/api/auth/verify-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
          signal: controller.signal
        });
        const data = await response.json().catch(() => null);
        if (!response.ok) throw new Error(data?.message || "Email verification failed. Please try again.");
        if (!controller.signal.aborted) setState({ loading: false, message: data.message, success: true });
      } catch (error) {
        if (!controller.signal.aborted) setState({ loading: false,
          message: error instanceof TypeError ? "Unable to connect. Check your connection and try again." : error.message,
          success: false });
      }
    }
    verify();
    return () => controller.abort();
  }, [token]);

  async function resend(event) {
    event.preventDefault();
    setSending(true);
    setResendError("");
    setResendMessage("");
    try {
      const response = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() })
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.message || "Could not resend the verification email.");
      setResendMessage(data.message);
    } catch (error) {
      setResendError(error instanceof TypeError ? "Unable to connect. Check your connection and try again." : error.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="email-verification" aria-live="polite">
      <h2>{state.loading ? "Verifying email" : state.success ? "Email verified" : "Verification link issue"}</h2>
      <p role={state.success ? "status" : state.loading ? "status" : "alert"}>{state.message}</p>
      {!state.loading && !state.success && (
        <form className="verification-resend" onSubmit={resend}>
          <label htmlFor="verification-email">Account email</label>
          <input id="verification-email" type="email" autoComplete="email" autoCapitalize="none"
            autoCorrect="off" value={email} onChange={event => setEmail(event.target.value)} required />
          {resendError && <span className="auth-field-error" role="alert">{resendError}</span>}
          {resendMessage && <span className="auth-field-hint" role="status">{resendMessage}</span>}
          <button type="submit" disabled={sending}>
            {sending ? "Sending…" : "Resend verification link"}
          </button>
        </form>
      )}
      {!state.loading && <button type="button" className="switch" onClick={() => onBack(state.success)}>Back to sign in</button>}
    </section>
  );
}
