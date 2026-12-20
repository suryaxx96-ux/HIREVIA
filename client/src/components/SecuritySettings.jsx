import { useEffect, useState } from "react";

export default function SecuritySettings({ onLogout }) {
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [secret, setSecret] = useState("");
  const [code, setCode] = useState("");
  const [backupCodes, setBackupCodes] = useState([]);
  const [backupSaved, setBackupSaved] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [sessions, setSessions] = useState([]);
  const [currentSessionTracked, setCurrentSessionTracked] = useState(true);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [revoking, setRevoking] = useState(false);
  const [revokingSession, setRevokingSession] = useState("");

  async function request(path, body) {
    const token = sessionStorage.getItem("hirevia_token");
    const response = await fetch("/api/auth/2fa/" + path, {
      method: body === undefined ? "GET" : "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) throw new Error(data?.message || "Security settings are unavailable.");
    return data;
  }

  useEffect(() => {
    let active = true;
    Promise.all([request("status"), loadSessions()])
      .then(([status]) => { if (active) setEnabled(status.enabled); })
      .catch(err => { if (active) setError(err.message); })
      .finally(() => { if (active) { setLoading(false); setSessionsLoading(false); } });
    return () => { active = false; };
  }, []);

  async function loadSessions() {
    const token = sessionStorage.getItem("hirevia_token");
    const response = await fetch("/api/auth/sessions", {
      headers: { Authorization: "Bearer " + token }
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) throw new Error(data?.message || "Could not load active sessions.");
    setSessions(data.sessions || []);
    setCurrentSessionTracked(Boolean(data.currentSessionTracked));
    return data;
  }

  async function signOutOthers() {
    if (!window.confirm("Sign out all other devices? You will stay signed in on this device.")) return;
    setRevoking(true); setError(""); setNotice("");
    try {
      const token = sessionStorage.getItem("hirevia_token");
      const response = await fetch("/api/auth/sessions/sign-out-others", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: "{}"
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.token) throw new Error(data?.message || "Could not sign out other sessions.");
      sessionStorage.setItem("hirevia_token", data.token);
      setNotice(data.message || "Other sessions have been signed out.");
      await loadSessions();
    } catch (err) { setError(err.message); }
    finally { setRevoking(false); }
  }

  async function signOutSession(session) {
    if (session.current || !window.confirm(`Sign out ${session.device}?`)) return;
    setRevokingSession(session.id); setError(""); setNotice("");
    try {
      const token = sessionStorage.getItem("hirevia_token");
      const response = await fetch(`/api/auth/sessions/${encodeURIComponent(session.id)}/sign-out`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: "{}"
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.message || "Could not sign out that device.");
      setNotice(data.message || "The selected device has been signed out.");
      await loadSessions();
    } catch (err) { setError(err.message); }
    finally { setRevokingSession(""); }
  }

  async function startSetup() {
    setWorking(true); setError(""); setNotice("");
    try {
      const data = await request("setup", {});
      setSecret(data.secret);
      setCode("");
    } catch (err) { setError(err.message); }
    finally { setWorking(false); }
  }

  async function enable(event) {
    event.preventDefault(); setWorking(true); setError(""); setNotice("");
    try {
      const data = await request("enable", { code });
      setEnabled(true);
      setSecret("");
      setCode("");
      setBackupCodes(data.backupCodes || []);
      setBackupSaved(false);
      setNotice("Two-factor authentication is enabled.");
    } catch (err) { setError(err.message); }
    finally { setWorking(false); }
  }

  async function disable(event) {
    event.preventDefault(); setWorking(true); setError(""); setNotice("");
    try {
      await request("disable", { code });
      setEnabled(false);
      setCode("");
      onLogout();
    } catch (err) { setError(err.message); }
    finally { setWorking(false); }
  }

  async function copyText(value, label) {
    setError("");
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable.");
      await navigator.clipboard.writeText(value);
      setNotice(`${label} copied.`);
    } catch {
      setError(`Could not copy ${label.toLowerCase()}. Select and copy it instead.`);
    }
  }

  if (loading) return <section className="security-panel" role="status">Loading security settings…</section>;

  const latestSession = [...sessions].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
  const latestSignIn = latestSession?.createdAt
    ? new Date(latestSession.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
    : "No Recent Sign-In Recorded";

  return (
    <section className="security-panel" aria-labelledby="security-title">
      <div className="security-layout">
        <div className="security-controls">
      <div className="security-panel-heading">
        <div>
          <h2 id="security-title">Two-Factor Authentication</h2>
          <p>Use A Code From Your Authenticator App To Add Another Layer Of Sign-In Protection</p>
        </div>
        <span className={`security-status${enabled ? " is-enabled" : ""}`}>{enabled ? "Enabled" : "Off"}</span>
      </div>

      {error && <p className="security-error" role="alert">{error}</p>}
      {notice && <p className="security-notice" role="status">{notice}</p>}

      {!enabled && !secret && <>
        <p>Set Up An Authenticator App For Sign-In Codes, Then Save Your One-Time Backup Codes Somewhere Safe</p>
        <button type="button" className="security-primary" onClick={startSetup} disabled={working}>
            {working ? "Preparing…" : "Set Up Two-Factor Authentication"}
        </button>
      </>}

      {!enabled && secret && <>
        <ol className="security-steps">
          <li>Open your authenticator app and add a new account named <strong>HIREVIA</strong>.</li>
          <li>Enter this setup key manually:</li>
        </ol>
        <div className="security-secret-row">
          <code>{secret}</code>
          <button type="button" onClick={() => copyText(secret, "Setup key")}>Copy key</button>
        </div>
        <p className="security-small-note">This setup key expires in 10 minutes. Keep it private.</p>
        <form className="security-code-form" onSubmit={enable}>
          <label htmlFor="two-factor-setup-code">Enter the six-digit code from the app</label>
          <input id="two-factor-setup-code" value={code} onChange={event => setCode(event.target.value)}
            inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" required />
          <button className="security-primary" type="submit" disabled={working}>{working ? "Verifying…" : "Verify and enable"}</button>
          <button className="security-secondary" type="button" onClick={() => { setSecret(""); setCode(""); }}>Cancel setup</button>
        </form>
      </>}

      {enabled && backupCodes.length > 0 && !backupSaved && <div className="backup-codes-panel">
        <h3>Save your backup codes</h3>
        <p>Each code works once if you lose access to your authenticator. Store them somewhere private. They won’t be shown again.</p>
        <ul>{backupCodes.map(codeValue => <li key={codeValue}><code>{codeValue}</code></li>)}</ul>
        <button type="button" className="security-secondary" onClick={() => copyText(backupCodes.join("\n"), "Backup codes")}>Copy backup codes</button>
        <button type="button" className="security-primary" onClick={() => { setBackupCodes([]); setBackupSaved(true); }}>I saved my backup codes</button>
      </div>}

      {enabled && (backupCodes.length === 0 || backupSaved) && <form className="security-code-form" onSubmit={disable}>
        <p>To turn it off, enter a current authenticator code or an unused backup code. This signs you out so you can sign in again.</p>
        <label htmlFor="two-factor-disable-code">Authenticator or backup code</label>
        <input id="two-factor-disable-code" value={code} onChange={event => setCode(event.target.value)}
          autoComplete="one-time-code" autoCapitalize="characters" required />
        <button className="security-danger" type="submit" disabled={working}>{working ? "Turning off…" : "Turn off two-factor authentication"}</button>
      </form>}

      <section className="active-sessions" aria-labelledby="active-sessions-title">
        <div className="sessions-heading">
          <div>
            <h3 id="active-sessions-title">Active sessions</h3>
            <p>Review devices that have signed in to your account.</p>
          </div>
          <button type="button" className="security-danger" onClick={signOutOthers} disabled={revoking || sessionsLoading}>
            {revoking ? "Signing out…" : "Sign out other devices"}
          </button>
        </div>
        {sessionsLoading ? <p role="status">Loading sessions…</p> : sessions.length ? (
          <ul className="session-list">
            {sessions.map(session => <li key={session.id}>
              <div>
                <strong>{session.current ? "This device (current)" : "Signed-in device"}</strong>
                <span>{session.device}</span>
                <time dateTime={session.createdAt}>Signed in {new Date(session.createdAt).toLocaleString()}</time>
              </div>
              {session.current && <span className="security-status is-enabled">Current</span>}
              {!session.current && <button type="button" className="security-session-revoke" disabled={revokingSession === session.id || revoking}
                onClick={() => signOutSession(session)}>{revokingSession === session.id ? "Signing Out…" : "Sign Out"}</button>}
            </li>)}
          </ul>
        ) : <p>No tracked sessions found.</p>}
        {!currentSessionTracked && <p className="security-small-note">This sign-in started before session tracking. Signing out other devices will also refresh this session.</p>}
        <p className="security-small-note">Signing out other devices also invalidates older sessions that aren’t listed yet.</p>
      </section>
        </div>
        <aside className="security-overview" aria-label="Security Overview">
          <span className="security-overview-kicker">ACCOUNT PROTECTION</span>
          <h3>Security At A Glance</h3>
          <p>A Clear View Of The Steps Protecting Your HIREVIA Account</p>
          <div className="security-overview-card">
            <span className="security-overview-icon">{enabled ? "✓" : "＋"}</span>
            <div><strong>Two-Factor Sign-In</strong><small>{enabled ? "Enabled For This Account" : "Add A Second Sign-In Check"}</small></div>
            <span className={`security-mini-status${enabled ? " on" : ""}`}>{enabled ? "On" : "Off"}</span>
          </div>
          <div className="security-overview-card">
            <span className="security-overview-icon">⌁</span>
            <div><strong>Active Devices</strong><small>{sessionsLoading ? "Checking Signed-In Devices" : `${sessions.length} ${sessions.length === 1 ? "Device" : "Devices"} Currently Listed`}</small></div>
            <span className="security-mini-count">{sessionsLoading ? "…" : sessions.length}</span>
          </div>
          <div className="security-overview-card security-latest-session">
            <span className="security-overview-icon">◷</span>
            <div><strong>Most Recent Sign-In</strong><small>{latestSignIn}</small></div>
          </div>
          <div className={`security-session-health${currentSessionTracked ? " healthy" : " needs-refresh"}`}>
            <span aria-hidden="true">{currentSessionTracked ? "✓" : "!"}</span>
            <div><strong>{currentSessionTracked ? "This Session Is Tracked" : "Refresh This Session"}</strong>
              <small>{currentSessionTracked ? "You Can Review This Device In Active Sessions" : "Sign Out Other Devices To Refresh Session Tracking"}</small></div>
          </div>
          <div className="security-overview-tip"><strong>{enabled ? "Keep Your Account Protected" : secret ? "Finish Your Security Setup" : "Recommended Next Step"}</strong>
            <p>{enabled ? "Keep Your Backup Codes Somewhere Private In Case You Lose Access To Your Authenticator" : secret ? "Verify The Code From Your Authenticator App To Complete Setup" : "Turn On Two-Factor Authentication To Add A Second Sign-In Check"}</p></div>
        </aside>
      </div>
    </section>
  );
}
