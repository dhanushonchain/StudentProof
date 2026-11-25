import { auth } from "@/auth";
import { DashNavigation } from "@/components/nav-bar/dash-nav-bar";
import { WebsiteNav } from "@/components/website-nav/WebsiteNav";
import { hasValidCredential } from "@/lib/credential-contract";
import { findSdkUserByWallet, getSdkClientByClientId } from "@/lib/sdk-store";
import { assertAuthorizeRequest, parseSdkFlowParams, resolveCredentialGate } from "@/lib/sdk-validation";
import type { Address } from "viem";
import { ConsentForm } from "./consent-form";

async function ErrorCard({ title, copy }: { title: string; copy: string }) {
  const session = await auth();
  const student = session && !session.user?.businessId
    ? { name: session.user?.name ?? "Student", image: session.user?.image ?? null, email: session.user?.email ?? undefined }
    : null;
  return (
    <main className="min-h-screen bg-[#F6F7FC] text-[#112252]">
      {student ? <DashNavigation context="other" user={student} /> : <WebsiteNav />}
      <div className="mx-auto flex min-h-[calc(100vh-72px)] max-w-2xl items-center justify-center px-4 py-12">
        <div className="w-full rounded-3xl border border-[#DCE3F2] bg-white p-10 text-center shadow-[0_12px_36px_rgba(2,31,148,0.08)] sm:p-12">
          <h1 className="text-2xl font-semibold tracking-tight text-[#021F94]" style={{ fontFamily: '"StudentProof Garamond", Georgia, serif' }}>{title}</h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-7" style={{ color: "var(--sp-muted-text)" }}>{copy}</p>
        </div>
      </div>
    </main>
  );
}

// Shown when the student is verified but holds no active credential: no
// redirect happens here (nothing consented yet), so the student returns to
// the app manually after verifying on StudentProof.
function VerificationRequiredCard({ mode }: { mode: string }) {
  return (
    <ErrorCard
      title="No active credential"
      copy={
        mode === "signup"
          ? "Complete verification on your StudentProof dashboard first — then return here through the application to share your new credential."
          : "This account holds no active StudentProof credential, so there is nothing to share yet. Verify on your dashboard, then try again."
      }
    />
  );
}

export default async function AuthorizePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;

  let params;
  try {
    params = parseSdkFlowParams(query);
  } catch {
    return <ErrorCard title="Authorization failed" copy="This authorization request is malformed. Restart it from the application." />;
  }

  const client = await getSdkClientByClientId(params.clientId);
  if (!client) {
    return <ErrorCard title="Authorization failed" copy="Unknown application. Check the client_id your integration was given." />;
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
    return <ErrorCard title="Authorization failed" copy="This authorization request is invalid. Restart it from the application." />;
  }

  const session = await auth();
  const walletPublicKey =
    session?.user && typeof session.user === "object" && !session.user.businessId
      ? (session.user.walletPublicKey as string | undefined)
      : undefined;

  if (typeof walletPublicKey !== "string" || walletPublicKey.length === 0) {
    return (
      <ErrorCard
        title="Sign in required"
        copy="Sign in with a student Google account to continue. Business accounts cannot authorize student-status sharing."
      />
    );
  }

  // Bounced back from the authorize POST when no active credential exists
  // (see route.ts): surfaced here, in our own UI, never to the app.
  const bounceError = typeof query.error === "string" ? query.error : Array.isArray(query.error) ? query.error[0] : null;
  if (bounceError === "verification_required") {
    return <VerificationRequiredCard mode={params.mode} />;
  }

  // Authoritative validity gate, same source as the public verify endpoint.
  // Anything but a currently-valid credential stops here, in our own UI.
  let gate: "proceed" | "verification_required" = "verification_required";
  try {
    const user = await findSdkUserByWallet(walletPublicKey);
    gate =
      user && (await hasValidCredential(walletPublicKey as Address))
        ? resolveCredentialGate({ hasValidCredential: true })
        : "verification_required";
  } catch {
    return (
      <ErrorCard
        title="Status check unavailable"
        copy="Credential status could not be read right now. Wait a moment and try again."
      />
    );
  }

  if (gate !== "proceed") {
    return <VerificationRequiredCard mode={params.mode} />;
  }

  const student = {
    name: session?.user?.name ?? "Student",
    image: session?.user?.image ?? null,
    email: session?.user?.email ?? undefined,
  };

  return (
    <main className="min-h-screen bg-[#F6F7FC] text-[#112252]">
      <DashNavigation context="other" user={student} />
      <div className="mx-auto flex min-h-[calc(100vh-72px)] max-w-2xl items-center justify-center px-4 py-12">
        <div className="w-full rounded-3xl border border-[#DCE3F2] bg-white p-10 shadow-[0_12px_36px_rgba(2,31,148,0.08)] sm:p-12">
          <h1 className="text-2xl font-semibold tracking-tight text-[#021F94] sm:text-3xl" style={{ fontFamily: '"StudentProof Garamond", Georgia, serif' }}>Share your student status?</h1>
          <p className="mx-auto mt-4 max-w-md text-sm leading-7" style={{ color: "var(--sp-muted-text)" }}>
          <strong className="text-[#112252]">{client.name}</strong> is asking for one fact only: whether
          you currently hold an active StudentProof credential. No email address, wallet address,
          ID details, or proofs leave StudentProof.
          </p>
          <div className="mx-auto mt-8 max-w-xs">
            <ConsentForm
              clientId={params.clientId}
              redirectUri={params.redirectUri}
              state={params.state}
              mode={params.mode}
              codeChallenge={params.codeChallenge}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
