import { useEffect, useRef, useState } from "react";

let identityScript;
function loadIdentity() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!identityScript) {
    identityScript = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.onload = resolve;
      script.onerror = () => {
        script.remove();
        identityScript = undefined;
        reject(new Error("Google sign-in could not load."));
      };
      document.head.appendChild(script);
    });
  }
  return identityScript;
}

export default function GoogleSignIn({ purpose = "login", onSuccess, hideWhenUnavailable = false }) {
  const button = useRef(null);
  const success = useRef(onSuccess);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  useEffect(() => { success.current = onSuccess; }, [onSuccess]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let submitting = false;
    const container = button.current;
    async function initialize() {
      try {
        const response = await fetch("/api/auth/google/config", { signal: controller.signal });
        const config = await response.json();
        if (!response.ok || !config.enabled) {
          if (active) setStatus("unavailable");
          return;
        }
        await loadIdentity();
        if (!active || !container) return;
        window.google.accounts.id.initialize({
          client_id: config.clientId,
          callback: async result => {
            if (submitting || !result.credential) return;
            submitting = true;
            setError("");
            try {
              const headers = { "Content-Type": "application/json", "X-Hirevia-Request": "google" };
              if (purpose === "link") headers.Authorization = "Bearer " + sessionStorage.getItem("hirevia_token");
              const res = await fetch("/api/auth/google" + (purpose === "link" ? "/link" : ""), {
                method: "POST", headers, body: JSON.stringify({ credential: result.credential })
              });
              const data = await res.json();
              if (!res.ok) throw new Error(data.message || "Google sign-in failed.");
              if (active) success.current(data);
            } catch (err) {
              if (active) setError(err instanceof TypeError ? "Unable to connect. Please try again." : err.message);
            } finally {
              submitting = false;
            }
          }
        });
        container.replaceChildren();
        window.google.accounts.id.renderButton(container, {
          type: "icon", theme: "outline", size: "large", shape: "circle", text: "continue_with"
        });
        setStatus("ready");
      } catch (err) {
        if (active && err.name !== "AbortError") setStatus("unavailable");
      }
    }
    initialize();
    return () => {
      active = false;
      controller.abort();
      container?.replaceChildren();
    };
  }, [purpose]);

  return (
    <div className="google-sign-in" hidden={hideWhenUnavailable && status !== "ready"}>
      {purpose === "link" && status === "ready" && <span>Link Google account</span>}
      <div ref={button} className="google-button-host" />
      {status !== "ready" && !hideWhenUnavailable && (
        <>
          <button type="button" disabled><span className="provider-google" aria-hidden="true">G</span> Login with Google</button>
          <small>{status === "loading" ? "Loading Google sign-in…" : "Google sign-in is not configured or unavailable."}</small>
        </>
      )}
      {error && <p role="alert" className="auth-field-error">{error}</p>}
    </div>
  );
}
