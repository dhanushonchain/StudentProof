"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import styles from "./ConnectPage.module.css";

// Client actions for /sdk/connect: Google sign-in preserves the full
// authorize parameter set through the OAuth callback URL. No secrets are
// involved — these are the third-party-supplied request parameters echoed back.
function authorizeUrl(params: {
  mode: string;
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
}): string {
  const search = new URLSearchParams({
    client_id: params.clientId,
    redirect_uri: params.redirectUri,
    state: params.state,
    mode: params.mode,
    code_challenge: params.codeChallenge,
    code_challenge_method: "S256",
  });
  return `/sdk/authorize?${search.toString()}`;
}

export type ConnectFlowParams = {
  mode: string;
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
};

// Always starts a fresh Google OAuth, even when a student session already
// exists. select_account forces the account chooser so the previous Google
// account is never picked silently.
export function ContinueWithGoogleButton(params: ConnectFlowParams) {
  const callbackUrl = authorizeUrl(params);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState(false);

  async function continueWithGoogle() {
    if (signingIn) return;
    setSigningIn(true);
    setError(false);
    try {
      await signIn("google", { callbackUrl }, { prompt: "select_account" });
    } catch {
      setError(true);
    } finally {
      setSigningIn(false);
    }
  }

  return (
    <>
      <button type="button" onClick={() => void continueWithGoogle()} disabled={signingIn} className={styles.googleButton}>
        <span className={styles.googleMark} aria-hidden="true">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.6 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12S17.4 12 24 12c3 0 5.7 1.1 7.8 3l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z" />
            <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.2 18.9 12 24 12c3 0 5.7 1.1 7.8 3l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
            <path fill="#4CAF50" d="M24 44c5.2 0 10-2 13.5-5.3l-6.2-5.2c-2.1 1.6-4.7 2.5-7.3 2.5-5.2 0-9.6-3.3-11.2-8l-6.5 5C9.6 39.5 16.2 44 24 44z" />
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-1.1 3.2-3.4 5.7-6.2 7.5l6.2 5.2C39.4 37.1 44 31.2 44 24c0-1.3-.1-2.3-.4-3.5z" />
          </svg>
        </span>
        <span>{signingIn ? "Opening Google…" : "Continue with Google"}</span>
        <span className={styles.buttonSpacer} aria-hidden="true" />
      </button>
      {error && <p className={styles.signInError} role="alert">Google sign-in could not start. Please try again.</p>}
    </>
  );
}
