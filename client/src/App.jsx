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
          <img src="/hirevia-favicon.svg" alt="" />
          <span>HIREVIA</span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#why-hirevia">Why HIREVIA</a>
          <a href="#workspace">Workspace</a>
          <a href="#method">How It Works</a>
        </nav>
        <div className="site-nav-actions">
          <button type="button" className="site-login" onClick={onLogin}>Sign In</button>
          <button type="button" className="site-register" onClick={onRegister}>Sign Up</button>
        </div>
      </header>

      <section className="site-hero" aria-labelledby="site-hero-title">
        <div className="site-hero-copy">
          <span className="site-eyebrow"><i /> A CLEARER PERSPECTIVE ON YOUR CAREER JOURNEY</span>
          <h1 id="site-hero-title">Find your next opportunity with <em>clarity and purpose.</em></h1>
          <p>Bring every application, interview, and next step into a thoughtful workspace, so you can focus on the work that moves you forward.</p>
          <div className="site-hero-note"><span aria-hidden="true">✦</span> A considered space for the work ahead.</div>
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
        </div>
      </section>

      <section className="site-why" id="why-hirevia" aria-labelledby="site-why-title">
        <div className="site-why-mascot" aria-hidden="true">
          <div className="site-why-orbit orbit-one" /><div className="site-why-orbit orbit-two" />
          <div className="site-why-note"><i aria-hidden="true">✓</i><span><b>Next step ready</b><small>Your path, in view</small></span></div>
          <CareerMascot signup />
        </div>
        <div className="site-why-copy">
          <span className="site-eyebrow">A MORE THOUGHTFUL SEARCH</span>
          <h2 id="site-why-title">A clearer way to move toward work that matters.</h2>
          <p>A career journey unfolds one decision at a time. HIREVIA brings each role, conversation, and next step into focus, so you can give your attention to the opportunity in front of you.</p>
          <a href="#workspace" className="site-text-link">Discover your workspace <span aria-hidden="true">→</span></a>
        </div>
      </section>

      <section className="site-workspace" id="workspace" aria-labelledby="site-workspace-title">
        <div className="site-section-heading site-section-heading-left">
          <span className="site-eyebrow">DESIGNED AROUND YOUR CAREER JOURNEY</span>
          <h2 id="site-workspace-title">A calmer way to keep your search in motion.</h2>
          <p>Keep roles, interviews, and preparation together—from your first interest to the conversation that matters.</p>
        </div>
        <div className="site-work-grid">
          <article className="site-work-card site-work-card-wide">
            <div className="site-work-card-copy"><span>01 / APPLICATIONS</span><h3>See the story behind every application.</h3><p>Keep roles, conversations, and thoughtful follow-ups together as your search unfolds.</p></div>
            <div className="pipeline-preview" aria-hidden="true">
              <div><i /><b>Saved</b><span>Role saved</span></div><div><i /><b>Applied</b><span>Application sent</span></div><div><i /><b>Interview</b><span>Next step ready</span></div>
            </div>
          </article>
          <article className="site-work-card site-work-card-calendar">
            <div className="site-work-card-copy"><span>02 / CALENDAR</span><h3>Be ready for the moments that matter.</h3><p>Bring interviews and follow-ups into view, with room to prepare for each one.</p></div>
            <div className="agenda-preview" aria-hidden="true"><span>UP NEXT</span><strong><i>14</i><b>Interview</b></strong><small>Role conversation · 10:30 AM</small><hr /><strong><i>18</i><b>Follow-up</b></strong><small>Check in with the hiring team</small></div>
          </article>
          <article className="site-work-card site-work-card-prep">
            <div className="site-work-card-copy"><span>03 / PREPARATION</span><h3>Put your strongest story forward.</h3><p>Keep tailored resumes and role notes ready for every new conversation.</p></div>
            <div className="prep-preview" aria-hidden="true"><div className="prep-file"><i>CV</i><span><b>Product Designer</b><small>Resume version · Updated</small></span><em>✓</em></div><div className="prep-lines"><i /><i /><i /></div></div>
          </article>
          <article className="site-work-card site-work-card-skills">
            <div className="site-work-card-copy"><span>04 / INSIGHTS</span><h3>Notice the momentum you are creating.</h3><p>Reflect on your progress and choose where your attention can make a difference.</p></div>
            <div className="momentum-preview" aria-hidden="true"><span>YOUR SEARCH</span><strong>Progress, made visible</strong><div><i /><i /><i /><i /><i /><i /><i /></div><small>Applications · Interviews · Offers</small></div>
          </article>
        </div>
      </section>

      <section className="site-method" id="method" aria-labelledby="site-method-title">
        <div className="site-method-heading">
          <div><span className="site-eyebrow">A RHYTHM THAT MOVES YOU FORWARD</span><h2 id="site-method-title">Make meaningful progress, one thoughtful step at a time.</h2></div>
          <p>A clear, repeatable process gives you space to stay organized and bring your best to each opportunity.</p>
        </div>
        <div className="site-method-grid">
          <article><span>01</span><h3>Give each opportunity a place</h3><p>Save the role, your first impressions, and the details you want to remember.</p></article>
          <article><span>02</span><h3>Let the next step find its moment</h3><p>Keep progress current and follow-ups visible as your conversations unfold.</p></article>
          <article><span>03</span><h3>Arrive ready to be yourself</h3><p>Bring your preparation and experience into every important conversation.</p></article>
        </div>
      </section>

      <section className="site-faq" aria-labelledby="site-faq-title">
        <div className="site-faq-intro"><span className="site-eyebrow">HERE WHEN YOU NEED US</span><h2 id="site-faq-title">Answers for a more confident start.</h2></div>
        <div className="site-faq-list">
          <details><summary>Can I use my Google account?</summary><p>Yes. Choose Google authentication from the sign-in form, or connect Google after you enter your workspace.</p></details>
          <details><summary>How do I recover access to my account?</summary><p>Request a secure password reset link using the email address associated with your HIREVIA account.</p></details>
          <details><summary>Can I keep important conversations on schedule?</summary><p>Add interview and follow-up dates to an application, then review what is coming up in your dashboard.</p></details>
        </div>
      </section>

      <section className="site-final-cta">
        <div className="site-final-cta-art" aria-hidden="true"><img src="/hirevia-favicon.svg" alt="" /><strong>HIREVIA</strong></div>
        <span className="site-eyebrow">YOUR NEXT CHAPTER STARTS WITH ONE STEP</span>
        <h2>Bring your career search into focus.</h2>
        <p>A thoughtful home for every application, conversation, and next step.</p>
      </section>

      <footer className="site-footer">
        <div className="site-footer-main">
          <div className="site-footer-brand">
            <a className="site-brand" href="/" aria-label="HIREVIA home"><img src="/hirevia-favicon.svg" alt="" /><span>HIREVIA</span></a>
            <p>Keep your next move in view.</p>
          </div>
          <div className="site-footer-column"><h3>Workspace</h3><a href="#workspace">Applications</a><a href="#workspace">Calendar</a><a href="#workspace">Resumes &amp; prep</a><a href="#workspace">Progress</a></div>
          <div className="site-footer-column"><h3>Your search</h3><a href="#method">How it works</a><a href="#why-hirevia">Why HIREVIA</a><a href="#workspace">Features</a></div>
          <div className="site-footer-column"><h3>Explore</h3><a href="#method">Our approach</a><a href="#workspace">Career tools</a><a href="#why-hirevia">About HIREVIA</a></div>
        </div>
        <div className="site-footer-bottom"><span>© {new Date().getFullYear()} HIREVIA</span><span>Built to help you move forward.</span></div>
      </footer>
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
  const [mode, setMode] = useState(() => {
    const page = new URLSearchParams(window.location.search).get("page");
    return resetToken ? "reset" : verificationToken ? "verify" : ["login", "register"].includes(page) ? page : "home";
  });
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

  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const nextMode = params.get("reset") ? "reset" : params.get("verify") ? "verify" : ["login", "register"].includes(params.get("page")) ? params.get("page") : "home";
      setMode(nextMode);
      setMessage("");
      setFormError("");
      setErrors({});
      setShowPassword(false);
      setForm(current => ({ ...current, password: "" }));
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const navigateToAuthPage = nextMode => {
    const url = new URL(window.location.href);
    url.searchParams.delete("reset");
    url.searchParams.delete("verify");
    if (nextMode === "home") url.searchParams.delete("page");
    else url.searchParams.set("page", nextMode);
    window.history.pushState({ hireviaPage: nextMode }, "", url.pathname + url.search + url.hash);
    setMode(nextMode);
    setMessage("");
    setFormError("");
    setErrors({});
    setShowPassword(false);
    setForm(current => ({ ...current, password: "" }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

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
    onLogin={() => navigateToAuthPage("login")}
    onRegister={() => navigateToAuthPage("register")}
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
            <a href="/" className="auth-brand auth-brand-link" aria-label="Back to HIREVIA home" title="Back to HIREVIA home"><div className="graduate-mark" aria-hidden="true">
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

            {mode === "register" && <button type="button" className="switch" disabled={loading}
              onClick={() => navigateToAuthPage("login")}>
              Already have an account? Sign in
            </button>}
            </>}
          </>
        )}

        {message && <p role="status" className="message">{message}</p>}
      </section>
    </main>
  );
}

export default App;
