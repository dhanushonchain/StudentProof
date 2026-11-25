import Link from "next/link";
import { auth } from "@/auth";
import { DashNavigation } from "@/components/nav-bar/dash-nav-bar";
import { WebsiteNav } from "@/components/website-nav/WebsiteNav";
import type { ProfileMenuUser } from "@/components/profile-menu/profile-menu";
import { getSdkClientByClientId } from "@/lib/sdk-store";
import { assertAuthorizeRequest, parseSdkFlowParams, SdkRequestError } from "@/lib/sdk-validation";
import { ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";
import { ContinueWithGoogleButton } from "./connect-actions";
import styles from "./ConnectPage.module.css";

function errorCopy(code: string): string {
  switch (code) {
    case "invalid_client":
      return "We could not find this application. Ask its developer to check the StudentProof client ID.";
    case "invalid_state":
      return "The connection request is incomplete. Return to the application and start again.";
    default:
      return "The connection request could not be checked. Return to the application and start again.";
  }
}

// OAuth entry point. Validate the full request before rendering the relying
// application's name or offering Google sign-in. Never redirect an invalid
// request to an unregistered URI.
export default async function ConnectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const session = await auth();
  const student: ProfileMenuUser | null = session && !session.user?.businessId
    ? { name: session.user?.name ?? "Student", image: session.user?.image ?? null, email: session.user?.email ?? undefined }
    : null;

  let params: ReturnType<typeof parseSdkFlowParams>;
  try {
    params = parseSdkFlowParams(query);
  } catch (error) {
    const code = error instanceof SdkRequestError ? error.message : "invalid_request";
    return <FlowErrorCard copy={errorCopy(code)} student={student} />;
  }

  const client = await getSdkClientByClientId(params.clientId);
  if (!client) {
    return <FlowErrorCard copy={errorCopy("invalid_client")} student={student} />;
  }

  try {
    assertAuthorizeRequest({
      clientId: params.clientId,
      redirectUri: params.redirectUri,
      state: params.state,
      registeredUris: client.redirectUris,
      env: process.env.NODE_ENV === "production" ? "production" : "development",
    });
  } catch {
    return <FlowErrorCard copy={errorCopy("invalid_redirect")} student={student} />;
  }

  const flowParams = {
    mode: params.mode,
    clientId: params.clientId,
    redirectUri: params.redirectUri,
    state: params.state,
    codeChallenge: params.codeChallenge,
  };

  return (
    <main className={styles.page}>
      {student ? <DashNavigation context="other" user={student} /> : <WebsiteNav />}
      <section className={styles.stage} aria-labelledby="connect-title">
        <div className={styles.card}>
          <Link href="/" className={styles.wordmark} aria-label="StudentProof home">StudentProof</Link>
          <div className={styles.introduction}>
            <p className={styles.context}>{params.mode === "signup" ? "Create an account for" : "Sign in to"} <strong>{client.name}</strong></p>
            <h1 id="connect-title">Continue with<br />StudentProof</h1>
            <p>Choose your Google account. We&apos;ll check your student credential, then ask you to approve sharing your status with {client.name}.</p>
          </div>
          <div className={styles.action}>
            <ContinueWithGoogleButton {...flowParams} />
            <p className={styles.privacyNote}><LockKeyhole size={16} aria-hidden="true" /> Your email and university details are not shared with {client.name}.</p>
          </div>
          <div className={styles.newStudent}>
            <p><strong>New to StudentProof?</strong> Verify your enrollment first, then return to {client.name} to connect.</p>
            <Link href="/dashboard">Go to student dashboard <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </div>
        <p className={styles.stageNote}>You choose whether to share your status on the next screen.</p>
      </section>
    </main>
  );
}

function FlowErrorCard({ copy, student }: { copy: string; student: ProfileMenuUser | null }) {
  return (
    <main className={styles.page}>
      {student ? <DashNavigation context="other" user={student} /> : <WebsiteNav />}
      <div className={styles.stage}>
        <div className={styles.errorCard}>
          <Link href="/" className={styles.wordmark} aria-label="StudentProof home">StudentProof</Link>
          <span className={styles.errorIcon}><ShieldCheck size={26} aria-hidden="true" /></span>
          <h1>Connection unavailable</h1>
          <p>{copy}</p>
          <Link href="/">Return to StudentProof <ArrowRight size={17} aria-hidden="true" /></Link>
        </div>
      </div>
    </main>
  );
}
