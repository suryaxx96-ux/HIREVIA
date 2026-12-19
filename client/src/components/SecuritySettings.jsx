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
    request("status")
      .then(data => { if (active) setEnabled(data.enabled); })
      .catch(err => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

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

  return (
    <section className="security-panel" aria-labelledby="security-title">
      <div className="security-panel-heading">
        <div>
          <h2 id="security-title">Two-Factor Authentication</h2>
          <p>Add a code from an authenticator app when you sign in.</p>
        </div>
        <span className={`security-status${enabled ? " is-enabled" : ""}`}>{enabled ? "Enabled" : "Off"}</span>
      </div>

      {error && <p className="security-error" role="alert">{error}</p>}
      {notice && <p className="security-notice" role="status">{notice}</p>}

      {!enabled && !secret && <>
        <p>Use an authenticator app to generate a fresh code each time you sign in. You’ll also receive one-time backup codes.</p>
        <button type="button" className="security-primary" onClick={startSetup} disabled={working}>
          {working ? "Preparing…" : "Set up two-factor authentication"}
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
    </section>
  );
}
