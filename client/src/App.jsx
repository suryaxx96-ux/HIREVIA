import "./components/typography.css";
import Dashboard from "./components/Dashboard";
import PasswordRecovery from "./components/PasswordRecovery";
import EmailVerification from "./components/EmailVerification";
import GoogleSignIn from "./components/GoogleSignIn";
import { useState, useEffect } from "react";
import "./App.css";
import { getMissingPasswordRequirements, getPasswordStrength, validateAuthForm } from "./authValidation";
import "./auth-form.css";

const API_URL = "/api/auth";

function CareerMascot({ signup = false }) {
  return (
<div className={`scene-character${signup ? " signup-character" : ""}`}>
          <div className="scene-wave">
            <div className="scene-wave-arm" />
            <div className="scene-glove"><i /><i /><i /><i /><i /></div>
            <div className="scene-cuff" />
          </div>
          <div className="scene-right-arm"><i className="scene-right-glove" /></div>
          <div className="scene-shoe shoe-left"><i /></div>
          <div className="scene-shoe shoe-right"><i /></div>
          <div className="scene-folder-back" />
          <div className="scene-folder-paper paper-one" />
          <div className="scene-folder-paper paper-two" />
          <div className="scene-folder-front">
            <div className="scene-face">
              <div className="scene-brow brow-left" /><div className="scene-brow brow-right" />
              <div className="scene-eye eye-left"><i /></div>
              <div className="scene-eye eye-right"><i /></div>
              <div className="scene-blush blush-left" /><div className="scene-blush blush-right" />
              <div className="scene-mouth" />
            </div>
            <div className="scene-pocket"><i /><i /><i /></div>
          </div>
        </div>
  );
}

function PublicHome({ onLogin, onRegister }) {
  return (
    <main className="site-home">
      <header className="site-nav">
        <a className="site-brand" href="/" aria-label="HIREVIA home">
          <img src="/hirevia-logo.png" alt="" />
          <span>HIREVIA</span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
        </nav>
        <div className="site-nav-actions">
          <button type="button" className="site-login" onClick={onLogin}>Sign in</button>
          <button type="button" className="site-register" onClick={onRegister}>Create account</button>
        </div>
      </header>

      <section className="site-hero" aria-labelledby="site-hero-title">
        <div className="site-hero-copy">
          <span className="site-eyebrow"><i /> YOUR CAREER SEARCH, IN ONE PLACE</span>
          <h1 id="site-hero-title">Make your next career move with <em>confidence.</em></h1>
          <p>Keep your applications, follow-ups, interviews, and resumes organized in one calm workspace.</p>
          <div className="site-hero-actions">
            <button type="button" className="site-register" onClick={onRegister}>Create your account <span aria-hidden="true">→</span></button>
            <button type="button" className="site-login" onClick={onLogin}>I already have an account</button>
          </div>
          <div className="site-hero-note"><span aria-hidden="true">✓</span> A clearer view of every opportunity you’re pursuing.</div>
        </div>

        <div className="landing-art" aria-hidden="true">
          <div className="scene-aura" />
          <div className="scene-star star-a" />
          <div className="scene-star star-b" />
          <div className="scene-star star-c" />
          <div className="scene-pearl pearl-a" />
          <div className="scene-pearl pearl-b" />
          <div className="scene-platform" />
          <div className="scene-calendar landing-calendar">
            <div className="calendar-rings"><i /><i /></div>
            <div className="calendar-top">Interview</div>
            <div className="calendar-grid">{Array.from({ length: 9 }, (_, index) => <i key={index} className={index === 4 ? "scene-selected-day" : ""} />)}</div>
          </div>
          <div className="scene-document landing-document">
            <div className="document-icon">✓</div>
            <div className="document-lines"><i /><i /><i /></div>
            <span>Application</span>
          </div>
          <CareerMascot />
          <div className="landing-floating-label">Your next step, organized</div>
        </div>
      </section>

      <section className="site-features" id="features" aria-labelledby="site-features-title">
        <div className="site-section-heading">
          <span className="site-eyebrow">A WORKSPACE THAT KEEPS UP</span>
          <h2 id="site-features-title">Everything for your search, together.</h2>
          <p>Spend less time keeping track and more time preparing for what’s next.</p>
        </div>
        <div className="site-feature-grid">
          <article className="site-feature-card"><span className="site-feature-icon">01</span><h3>Track every application</h3><p>See where each opportunity stands and keep the important details close.</p></article>
          <article className="site-feature-card"><span className="site-feature-icon">02</span><h3>Stay on top of follow-ups</h3><p>Keep interview dates and next steps visible so nothing slips through the cracks.</p></article>
          <article className="site-feature-card"><span className="site-feature-icon">03</span><h3>Prepare with purpose</h3><p>Bring your resumes, role notes, and interview preparation into one workspace.</p></article>
        </div>
      </section>

      <section className="site-workflow" id="how-it-works" aria-labelledby="site-workflow-title">
        <div className="site-section-heading">
          <span className="site-eyebrow">A SIMPLE ROUTINE</span>
          <h2 id="site-workflow-title">From first application to next opportunity.</h2>
        </div>
        <ol className="site-steps">
          <li><span>1</span><div><h3>Save the role</h3><p>Add a company, position, and the details you want to remember.</p></div></li>
          <li><span>2</span><div><h3>Keep your progress current</h3><p>Update your status and note upcoming interviews or follow-ups.</p></div></li>
          <li><span>3</span><div><h3>Get ready for what’s next</h3><p>Keep your preparation and resume versions easy to find.</p></div></li>
        </ol>
        <div className="site-bottom-cta">
          <div><h2>Make space for your next opportunity.</h2><p>Start organizing your career search with HIREVIA.</p></div>
          <button type="button" className="site-register" onClick={onRegister}>Create your account <span aria-hidden="true">→</span></button>
        </div>
      </section>

      <footer className="site-footer"><a className="site-brand" href="/" aria-label="HIREVIA home"><img src="/hirevia-logo.png" alt="" /><span>HIREVIA</span></a><span>Keep your next move in view.</span></footer>
    </main>
  );
}

function App() {
  useEffect(() => {
    let style = "signature";
    try {
      localStorage.removeItem("hirevia_remember_email_enabled");
      localStorage.removeItem("hirevia_saved_email");
      const saved = localStorage.getItem("hirevia_font_style");
      if (["signature", "editorial", "modern", "classic"].includes(saved)) style = saved;
    } catch {
      // Use the default typography when storage is unavailable.
    }
    document.documentElement.dataset.fontStyle = style;
  }, []);

  const [resetToken, setResetToken] = useState(
    () => new URLSearchParams(window.location.search).get("reset") || ""
  );
  const [verificationToken, setVerificationToken] = useState(
    () => new URLSearchParams(window.location.search).get("verify") || ""
  );
  const [mode, setMode] = useState(resetToken ? "reset" : verificationToken ? "verify" : "home");
  useEffect(() => {
    if (!resetToken && !verificationToken) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("reset");
    url.searchParams.delete("verify");
    window.history.replaceState(null, "", url.href);
  }, [resetToken, verificationToken]);
  const [form, setForm] = useState(() => ({
    name: "",
    email: "",
    password: ""
  }));
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [user, setUser] = useState(null);
  const [twoFactorChallenge, setTwoFactorChallenge] = useState(null);
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [verificationPending, setVerificationPending] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState("");
  const [verificationSending, setVerificationSending] = useState(false);
  const passwordStrength = mode === "register" && form.password
    ? getPasswordStrength(form.password)
    : null;
  const passwordRequirements = mode === "register" && form.password
    ? getMissingPasswordRequirements(form.password)
    : [];

  const [restoring, setRestoring] = useState(
    () => !resetToken && !verificationToken && Boolean(sessionStorage.getItem("hirevia_token"))
  );

  useEffect(() => {
    if (resetToken || verificationToken) return;
    const token = sessionStorage.getItem("hirevia_token");
    if (!token) return;

    const controller = new AbortController();

    async function restoreSession() {
      try {
        const response = await fetch(API_URL + "/me", {
          headers: { Authorization: "Bearer " + token },
          signal: controller.signal
        });

        if (response.status === 401) {
          sessionStorage.removeItem("hirevia_token");
          setMessage("Session expired. Please sign in again.");
          return;
        }

        if (!response.ok) {
          throw new Error("Unable to restore session.");
        }

        const data = await response.json();
        setUser(data.user);
      } catch (error) {
        if (error.name !== "AbortError") {
          setMessage(error.message);
        }
      } finally {
        if (!controller.signal.aborted) setRestoring(false);
      }
    }

    restoreSession();
    return () => controller.abort();
  }, [resetToken, verificationToken]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm(current => ({ ...current, [name]: value }));
    setErrors(current => ({ ...current, [name]: undefined }));
    setFormError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setFormError("");
    const nextErrors = validateAuthForm(form, mode);
    setErrors(nextErrors);
    const firstField = Object.keys(nextErrors)[0];
    if (firstField) {
      document.getElementById(firstField === "password" ? "hirevia-password" : "auth-" + firstField)?.focus();
      return;
    }
    setLoading(true);

    try {
      const response = await fetch(API_URL + "/" + mode, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, email: form.email.trim(), name: form.name.trim() })
      });

      const data = await response.json().catch(() => null);
      if (!data) throw new Error("The server returned an unexpected response. Please try again.");

      if (!response.ok) {
        const error = new Error(data.message || "Request failed");
        error.code = data.code;
        throw error;
      }

      if (mode === "register") {
        setMode("login");
        setShowPassword(false);
        setForm({ ...form, password: "" });
        setVerificationEmail(form.email.trim());
        setVerificationPending(true);
        setMessage("Check your email for a verification link before signing in.");
      } else {
        if (data.requiresTwoFactor && data.challengeToken) {
          setTwoFactorChallenge(data.challengeToken);
          setTwoFactorCode("");
          return;
        }
        sessionStorage.setItem("hirevia_token", data.token);
        setUser(data.user);
        setForm({ ...form, password: "" });
      }
    } catch (error) {
      if (error.code === "EMAIL_NOT_VERIFIED" || error.code === "VERIFICATION_EMAIL_FAILED") {
        setVerificationEmail(form.email.trim());
        setVerificationPending(true);
      }
      if (error.message === "Email already registered") {
        setErrors(current => ({ ...current, email: "This email is already registered. Sign in or use another email." }));
        document.getElementById("auth-email")?.focus();
      } else {
        const message = error.code === "EMAIL_NOT_VERIFIED" || error.code === "VERIFICATION_EMAIL_FAILED"
          ? "Verify your email before signing in."
          : error.message || "We couldn't complete your request. Please try again.";
        setFormError(error instanceof TypeError ? "Unable to connect. Check your connection and try again." : message);
      }
    } finally {
      setLoading(false);
    }
  }

  async function completeTwoFactor(event) {
    event.preventDefault();
    setLoading(true);
    setFormError("");
    try {
      const response = await fetch(API_URL + "/login/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeToken: twoFactorChallenge, code: twoFactorCode.trim() })
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.token) throw new Error(data?.message || "Could not verify that code.");
      sessionStorage.setItem("hirevia_token", data.token);
      setUser(data.user);
      setTwoFactorChallenge(null);
      setTwoFactorCode("");
    } catch (error) {
      setFormError(error instanceof TypeError ? "Unable to connect. Check your connection and try again." : error.message);
    } finally {
      setLoading(false);
    }
  }

  async function resendVerification() {
    const email = verificationEmail || form.email.trim();
    if (!email) {
      setFormError("Enter your email address first.");
      document.getElementById("auth-email")?.focus();
      return;
    }
    setVerificationSending(true);
    setFormError("");
    setMessage("");
    try {
      const response = await fetch(API_URL + "/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.message || "Could not resend the verification email.");
      // Keep the verification resend response private and avoid a persistent page notice.
      setMessage("");
    } catch (error) {
      const message = error.message || "Could not resend the verification email. Please try again.";
      setFormError(error instanceof TypeError ? "Unable to connect. Check your connection and try again." : message);
    } finally {
      setVerificationSending(false);
    }
  }

  function logout() {
    const token = sessionStorage.getItem("hirevia_token");
    if (token) {
      fetch("/api/auth/sessions/sign-out-current", {
        method: "POST",
        headers: { Authorization: "Bearer " + token }
      }).catch(() => {});
    }
    sessionStorage.removeItem("hirevia_token");
    setUser(null);
    setMessage("");
  }

  if (restoring) return <p role="status">Loading HIREVIA...</p>;

  if (user) return <Dashboard user={user} onLogout={logout} onGoogleLinked={setUser} />;
  if (mode === "home") return <PublicHome
    onLogin={() => { setMode("login"); setMessage(""); setFormError(""); window.scrollTo({ top: 0, behavior: "smooth" }); }}
    onRegister={() => { setMode("register"); setMessage(""); setFormError(""); window.scrollTo({ top: 0, behavior: "smooth" }); }}
  />;

  const recoveryMode = mode === "forgot" || mode === "reset";
  const signupMode = mode === "register";

  return (
    <main className="auth-page">
      <section className={`career-art scene${recoveryMode ? " recovery-scene" : signupMode ? " signup-scene" : ""}`} aria-hidden="true">
        <div className="scene-aura" />
        
        
        <div className="scene-star star-a" />
        <div className="scene-star star-b" />
        <div className="scene-star star-c" />
        <div className="scene-pearl pearl-a" />
        <div className="scene-pearl pearl-b" />
        <div className="scene-platform" />
        {recoveryMode ? (
          <>
            <div className="recovery-phone">
              <div className="recovery-phone-camera" />
              <div className="recovery-phone-screen">
                <span>Reset access</span>
                <div className="recovery-phone-lock">
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <rect x="5" y="10" width="14" height="11" rx="3" />
                    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                    <circle cx="12" cy="15" r="1" />
                  </svg>
                </div>
                <div className="recovery-phone-dots"><i /><i /><i /><i /></div>
                <div className="recovery-phone-button" />
              </div>
            </div>
            <div className="recovery-hint-bubble">
              <span>?</span>
              <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
                <circle cx="10" cy="16" r="5" />
                <path d="M15 16h13l-3 3 3 3h-5l-2-3h-6M10 13v6" />
              </svg>
            </div>
          </>
        ) : (
          <div className={`scene-calendar${signupMode ? " signup-calendar" : ""}`}>
            <div className="calendar-rings"><i /><i /></div>
            <div className="calendar-top">{signupMode ? "Create Profile" : "Interview"}</div>
            <div className="calendar-grid">
              {Array.from({ length: 9 }, (_, i) => <i key={i} className={i === 4 ? "scene-selected-day" : ""} />)}
            </div>
          </div>
        )}
        {!recoveryMode && <div className={`scene-document${signupMode ? " signup-document" : ""}`}>
          <div className="document-icon">✓</div>
          <div className="document-lines"><i /><i /><i /></div>
          <span>{signupMode ? "Profile Ready" : "Application"}</span>
        </div>}
        <CareerMascot signup={signupMode} />
      </section>

      <section className="auth-card" data-mode={mode}>
        {user ? (
          <>
            <h2>Welcome, {user.name}</h2>
            <p>You are signed in to HIREVIA.</p>
            <button onClick={logout}>Sign out</button>
          </>
        ) : (
          <>
            <a href="/" className="auth-brand auth-brand-link" aria-label="HIREVIA home"><div className="graduate-mark" aria-hidden="true">
              <div className="graduate-face">
                <i className="graduate-eye graduate-eye-left" />
                <i className="graduate-eye graduate-eye-right" />
                <i className="graduate-cheek graduate-cheek-left" />
                <i className="graduate-cheek graduate-cheek-right" />
                <i className="graduate-smile" />
              </div>
              <div className="graduate-cap-band" />
              <div className="graduate-cap-top" />
              <div className="graduate-tassel" />
            </div><span>HIREVIA</span></a>
            {mode === "verify" ? (
              <EmailVerification token={verificationToken} onBack={verified => {
                setVerificationToken("");
                setMode("login");
                setMessage(verified ? "Email verified. You can now sign in." : "");
                if (verified) setVerificationPending(false);
              }} />
            ) : ["forgot", "reset"].includes(mode) ? (
              <PasswordRecovery mode={mode} token={resetToken}
                onBack={() => { setResetToken(""); setMode("login"); setFormError(""); }}
                onComplete={() => {
                  sessionStorage.removeItem("hirevia_token");
                  setResetToken("");
                  setMode("login");
                  setForm(current => ({ ...current, password: "" }));
                  setMessage("Password updated. Please sign in.");
                }} />
            ) : twoFactorChallenge ? <>
              <h2>Two-Factor Verification</h2>
              <p>Enter the six-digit code from your authenticator app, or use one of your backup codes.</p>
              <form onSubmit={completeTwoFactor} aria-busy={loading}>
                <div className="auth-input-field">
                  <label htmlFor="two-factor-code">Verification code</label>
                  <input id="two-factor-code" value={twoFactorCode} onChange={event => setTwoFactorCode(event.target.value)}
                    autoComplete="one-time-code" autoCapitalize="characters" inputMode="text" required />
                </div>
                {formError && <p role="alert" className="auth-form-error">{formError}</p>}
                <button type="submit" className="auth-submit-button" disabled={loading} aria-busy={loading}>
                  {loading ? <><span className="auth-loading-spinner" aria-hidden="true" /><span>Verifying...</span></> : "Verify and Sign In"}
                </button>
              </form>
              <button type="button" className="switch" disabled={loading} onClick={() => {
                setTwoFactorChallenge(null);
                setTwoFactorCode("");
                setFormError("");
                setForm(current => ({ ...current, password: "" }));
              }}>Back to sign in</button>
            </> : <>
            <h2>{mode === "login" ? "Login" : "Create Your Account"}</h2>
            <p>{mode === "login" ? "Sign In To Your Career Workspace" : "Start Tracking Your Opportunity"}</p>

            <form onSubmit={handleSubmit} noValidate aria-busy={loading}>
              {mode === "register" && (
                <div className="auth-input-field">
                  <label htmlFor="auth-name">Full Name</label>
                  <input id="auth-name" name="name" value={form.name} autoComplete="name"
                    onChange={handleChange} required aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? "auth-name-error" : undefined} />
                  {errors.name && <span id="auth-name-error" className="auth-field-error">{errors.name}</span>}
                </div>
              )}

              <div className="auth-input-field">
                <label htmlFor="auth-email">Email</label>
                <span className="email-wrap"><svg className="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="14" rx="3" />
                    <path d="m4 7 8 6 8-6" />
                  </svg><input type="email" name="email"
                  value={form.email} onChange={handleChange}
                  id="auth-email" autoComplete="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="you@example.com" required
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "auth-email-error" : undefined} /></span>
                {errors.email && <span id="auth-email-error" className="auth-field-error">{errors.email}</span>}
              </div>

              <div className="password-field">
                <label className="auth-field-label" htmlFor="hirevia-password">Password</label>
                <span className="password-wrap"><svg className="field-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="5" y="10" width="14" height="11" rx="3" />
                      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                    </svg>
                  <input id="hirevia-password" type={showPassword ? "text" : "password"}
                    name="password" value={form.password} onChange={handleChange}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                      placeholder="Enter your password" required
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? "auth-password-error" : passwordRequirements.length ? "auth-password-requirements" : undefined} />
                  <button type="button" className="password-toggle"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>
                    <svg viewBox="0 0 24 24" width="21" height="21" fill="none"
                      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"
                      strokeLinejoin="round" aria-hidden="true">
                      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                      <circle cx="12" cy="12" r="3" />
                      {showPassword && <path d="m3 3 18 18" />}
                    </svg>
                  </button>
                </span>
                {errors.password ? <span id="auth-password-error" className="auth-field-error">{errors.password}</span>
                  : null}
                {passwordStrength && (
                  <div className={`password-strength strength-${passwordStrength.score}`} role="status" aria-live="polite">
                    <span className="password-strength-label">Password strength: {passwordStrength.label}</span>
                    <span className="password-strength-bars" aria-hidden="true">
                      {[1, 2, 3, 4].map(level => <i key={level} className={level <= passwordStrength.score ? "is-filled" : ""} />)}
                    </span>
                  </div>
                )}
                {passwordRequirements.length > 0 && (
                  <ul id="auth-password-requirements" className="password-requirements" role="status" aria-live="polite">
                    {passwordRequirements.map(requirement => <li key={requirement}>{requirement}</li>)}
                  </ul>
                )}
              </div>

              {formError && <p role="alert" className="auth-form-error">{formError}</p>}
              <button type="submit" className="auth-submit-button" disabled={loading} aria-busy={loading}>
                {loading ? <><span className="auth-loading-spinner" aria-hidden="true" />
                  <span>{mode === "login" ? "Signing in..." : "Creating your account..."}</span></> :
                  mode === "login" ? "Login Now" : "Register"}
              </button>
            </form>

            {mode === "login" && (
              <button type="button" className="recovery-link" disabled={loading} onClick={() => {
                setMode("forgot");
                setFormError("");
                setErrors({});
                setMessage("");
                setShowPassword(false);
                setForm(current => ({ ...current, password: "" }));
              }}>Forgot Password?</button>
            )}
            {mode === "login" && verificationPending && (
              <button type="button" className="recovery-link" disabled={verificationSending} onClick={resendVerification}>
                {verificationSending ? "Sending verification email…" : "Resend Verification Email"}
              </button>
            )}
            {mode === "login" && (
              <div className="social-login">
                <div className="social-divider"><span>Or</span></div>
                <GoogleSignIn onSuccess={data => {
                  if (data.requiresTwoFactor && data.challengeToken) {
                    setTwoFactorChallenge(data.challengeToken);
                    setTwoFactorCode("");
                  } else {
                    sessionStorage.setItem("hirevia_token", data.token);
                    setUser(data.user);
                    setForm(current => ({ ...current, password: "" }));
                  }
                }} />
              </div>
            )}

            <button type="button" className="switch" disabled={loading} onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setMessage("");
              setErrors({});
              setFormError("");
              setShowPassword(false);
              setForm(current => ({ ...current, password: "" }));
            }}>
              {mode === "login"
                ? "Create An Account"
                : "Sign in"}
            </button>
            </>}
          </>
        )}

        {message && <p role="status" className="message">{message}</p>}
      </section>
    </main>
  );
}

export default App;
