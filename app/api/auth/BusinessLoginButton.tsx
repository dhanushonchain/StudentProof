"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { signIn } from "next-auth/react";
import { ArrowRight, Fingerprint, KeyRound, ShieldCheck, X } from "lucide-react";
import styles from "./BusinessLoginButton.module.css";

function GoogleMark() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className={styles.googleIcon} aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.6 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12S17.4 12 24 12c3 0 5.7 1.1 7.8 3l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.2 18.9 12 24 12c3 0 5.7 1.1 7.8 3l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 10-2 13.5-5.3l-6.2-5.2c-2.1 1.6-4.7 2.5-7.3 2.5-5.2 0-9.6-3.3-11.2-8l-6.5 5C9.6 39.5 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-1.1 3.2-3.4 5.7-6.2 7.5l6.2 5.2C39.4 37.1 44 31.2 44 24c0-1.3-.1-2.3-.4-3.5z" />
    </svg>
  );
}

type DeveloperFlow = "api" | "oauth";

// Both paths use the developer provider, while each popup explains its own integration.
export default function BusinessLoginButton({
  flow = "api",
  label,
}: {
  flow?: DeveloperFlow;
  label?: string;
}) {
  const isOAuth = flow === "oauth";
  const [open, setOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const trigger = triggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]");
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      trigger?.focus();
    };
  }, [open]);

  async function continueWithGoogle() {
    if (signingIn) return;
    setSigningIn(true);
    setError(false);
    try {
      await signIn("google-business", { callbackUrl: isOAuth ? "/sdk#oauth-apps" : "/sdk#api-keys" });
    } catch {
      setError(true);
    } finally {
      setSigningIn(false);
    }
  }

  return (
    <>
      <button ref={triggerRef} type="button" className={styles.trigger} onClick={() => setOpen(true)}>
        <GoogleMark />
        <span>{label ?? (isOAuth ? "Sign in to register an app" : "Get API Access (Free Beta)")}</span>
        <ArrowRight size={17} aria-hidden="true" />
      </button>

      {open && createPortal(
        <div className={styles.backdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
          <div ref={dialogRef} className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="developer-login-title" aria-describedby="developer-login-description">
            <button ref={closeRef} type="button" className={styles.close} onClick={() => setOpen(false)} aria-label="Close developer sign in">
              <X size={19} aria-hidden="true" />
            </button>

            <div className={styles.logo}><Image src="/figma-home/logo-mark.svg" alt="" width={40} height={25} /></div>
            <p className={styles.eyebrow}>{isOAuth ? "Developer / OAuth application" : "Developer / API access"}</p>
            <h2 id="developer-login-title">{isOAuth ? "Add student sign-in to your app." : "Get your verification API key."}</h2>
            <p id="developer-login-description" className={styles.description}>
              {isOAuth
                ? "Sign in with Google to register your application and configure its allowed callback URLs. Then connect students with StudentProof OAuth and PKCE."
                : "Sign in with Google to create an API key. Your server can use it to check whether a wallet holds an active StudentProof credential."}
            </p>

            <div className={styles.capabilities}>
              {isOAuth ? (
                <>
                  <div><Fingerprint size={19} aria-hidden="true" /><span>Register an app and its callback URLs</span></div>
                  <div><ShieldCheck size={19} aria-hidden="true" /><span>Use PKCE and verify signed assertions</span></div>
                </>
              ) : (
                <>
                  <div><KeyRound size={19} aria-hidden="true" /><span>Create and manage server-side API keys</span></div>
                  <div><ShieldCheck size={19} aria-hidden="true" /><span>Check a wallet&apos;s live credential status</span></div>
                </>
              )}
            </div>

            {error && <p className={styles.error} role="alert">Could not start Google sign-in. Please try again.</p>}
            <button type="button" className={styles.googleButton} onClick={() => void continueWithGoogle()} disabled={signingIn}>
              <span className={styles.googleBadge}><GoogleMark /></span>
              <span>{signingIn ? "Opening Google…" : "Continue with Google"}</span>
              <span className={styles.buttonSpacer} aria-hidden="true" />
            </button>
            <p className={styles.note}>
              {isOAuth ? "Keep your client secret on your server. Students never share their email with your app in this flow." : "Keep your API key on your server. A wallet address is required for this verification method."}
            </p>
          </div>
        </div>, document.body
      )}
    </>
  );
}
