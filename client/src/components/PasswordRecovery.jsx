import { useState } from "react";
import { getMissingPasswordRequirements, getPasswordStrength, isStrongPassword } from "../authValidation";

export default function PasswordRecovery({ mode, token, onBack, onComplete }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const reset = mode === "reset";
  const passwordStrength = reset && password ? getPasswordStrength(password) : null;
  const passwordRequirements = reset && password ? getMissingPasswordRequirements(password) : [];

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (reset && (!token || !isStrongPassword(password) ||
        new TextEncoder().encode(password).length > 72)) {
      setError("Use 12+ characters with uppercase and lowercase letters, a number, and a symbol (maximum 72 UTF-8 bytes).");
      return;
    }
    if (reset && password !== confirm) {
      setError("Make sure both passwords match.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/auth/" + (reset ? "reset-password" : "forgot-password"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reset ? { token, password } : { email: email.trim() })
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) throw new Error(data?.message || "Recovery is unavailable. Try again.");
      if (reset) onComplete();
      else setSent(true);
    } catch (err) {
      setError(err instanceof TypeError ? "Unable to connect. Please try again." : err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <h2>{reset ? "Reset Password" : "Forgot Password?"}</h2>
      <p>{reset ? "Choose a new password for your HIREVIA account." :
        "Enter your account email to request a reset link."}</p>
      {sent ? (
        <p role="status" className="recovery-notice">
          If an account exists for that email, a reset link will arrive shortly. The link expires in 20 minutes.
        </p>
      ) : reset && !token ? (
        <p role="alert" className="auth-field-error">This reset link is invalid. Request a new link.</p>
      ) : (
        <form onSubmit={submit} aria-busy={loading}>
          {reset ? (
            <>
              <div className="auth-input-field">
                <label htmlFor="recovery-password">New password</label>
                <input id="recovery-password" type="password" autoComplete="new-password" value={password}
                  onChange={event => setPassword(event.target.value)} required />
                {passwordStrength && (
                  <div className={`password-strength strength-${passwordStrength.score}`} role="status" aria-live="polite">
                    <span className="password-strength-label">Password strength: {passwordStrength.label}</span>
                    <span className="password-strength-bars" aria-hidden="true">
                      {[1, 2, 3, 4].map(level => <i key={level} className={level <= passwordStrength.score ? "is-filled" : ""} />)}
                    </span>
                  </div>
                )}
                {passwordRequirements.length > 0 && (
                  <ul className="password-requirements" role="status" aria-live="polite">
                    {passwordRequirements.map(requirement => <li key={requirement}>{requirement}</li>)}
                  </ul>
                )}
              </div>
              <div className="auth-input-field">
                <label htmlFor="recovery-confirm-password">Confirm password</label>
                <input id="recovery-confirm-password" type="password" autoComplete="new-password" value={confirm}
                  onChange={event => setConfirm(event.target.value)} required />
              </div>
            </>
          ) : (
            <label>Email
              <input type="email" autoComplete="email" value={email}
                onChange={event => setEmail(event.target.value)} placeholder="you@example.com" required />
            </label>
          )}
          {error && <p role="alert" className="auth-form-error">{error}</p>}
          <button type="submit" disabled={loading}>
            {loading ? "Please wait..." : reset ? "Update Password" : "Send Reset Link"}
          </button>
        </form>
      )}
      <button type="button" className="switch" disabled={loading} onClick={onBack}>Back To Sign In</button>
    </>
  );
}
