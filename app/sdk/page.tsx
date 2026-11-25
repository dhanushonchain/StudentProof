import { auth } from "@/auth";
import { DashNavigation } from "@/components/nav-bar/dash-nav-bar";
import { WebsiteNav } from "@/components/website-nav/WebsiteNav";
import { ArrowRight, Fingerprint, Wallet } from "lucide-react";
import DeveloperKeysPanel from "./DeveloperKeysPanel";
import DeveloperOAuthPanel from "./DeveloperOAuthPanel";
import AgentIntegrationPrompt from "./AgentIntegrationPrompt";
import CredentialsExplained from "./CredentialsExplained";
import { SdkAccessPanel, SdkEndpointDocs, SdkOAuthDocs } from "./sdk-content";
import styles from "./SdkPage.module.css";

export default async function SDKPage() {
  const session = await auth();
  const businessId = session?.user?.businessId;
  const freshApiKey = session?.user?.businessApiKeyOnce;
  const student = session && !businessId
    ? { name: session.user?.name ?? "Student", image: session.user?.image ?? null, email: session.user?.email ?? undefined }
    : null;
  const accessPanel = <SdkAccessPanel businessId={businessId} freshApiKey={freshApiKey} />;

  return (
    <main className={styles.page}>
      {student ? <DashNavigation context="other" user={student} /> : <WebsiteNav />}

      <div className={styles.container}>
        <section className={styles.hero} aria-labelledby="sdk-title">
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>StudentProof for developers</p>
            <h1 id="sdk-title">Student verification for your app.</h1>
            <p className={styles.heroLead}>
              Let students prove their status through StudentProof. Choose a walletless sign-in flow or check an existing wallet address with an API key.
            </p>
            <div className={styles.heroActions}>
              <a className={styles.primaryAction} href="#choose-integration">Choose an integration <ArrowRight size={17} aria-hidden="true" /></a>
              <a className={styles.secondaryAction} href="#developer-workspace">Open developer tools</a>
            </div>
            <p className={styles.heroNote}>OAuth uses <strong>@studentproof/sdk</strong> and PKCE. The wallet API works over HTTP.</p>
          </div>

          <div className={styles.preview} aria-label="Illustrative OAuth verification result">
            <div className={styles.previewTop}>
              <span className={styles.previewDot} aria-hidden="true" />
              <span>OAuth / PKCE</span>
              <span className={styles.previewLabel}>Example flow</span>
            </div>
            <div className={styles.previewBody}>
              <div className={styles.flowStep}><span>01</span><p>Student authorizes your app</p></div>
              <div className={styles.flowStep}><span>02</span><p>Your server exchanges the code</p></div>
              <div className={styles.flowStep}><span>03</span><p>Verify the signed assertion</p></div>
              <div className={styles.previewResult}>
                <p>After verification</p>
                <pre>
                  {'{\n  '}<span className={styles.previewKey}>&quot;valid&quot;</span>{': '}<span className={styles.previewBoolean}>true</span>{',\n  '}
                  <span className={styles.previewKey}>&quot;sub&quot;</span>{': '}<span className={styles.previewString}>&quot;app-specific-id&quot;</span>{'\n}'}
                </pre>
              </div>
              <p className={styles.previewFootnote}>Your app receives status and a pairwise identifier. No student email or wallet address is shared in this flow.</p>
            </div>
          </div>
        </section>

        <nav className={styles.sectionNav} aria-label="SDK page sections">
          <a href="#choose-integration">Integration paths</a>
          <a href="#developer-workspace">Developer tools</a>
          <a href="#oauth-guide">OAuth guide</a>
          <a href="#api-reference">Wallet API</a>
          <a href="#credentials-explained">Credentials</a>
        </nav>

        <section id="choose-integration" className={styles.section} aria-labelledby="paths-title">
          <div className={styles.sectionIntro}>
            <p className={styles.eyebrow}>Start here</p>
            <h2 id="paths-title">Choose how students verify</h2>
            <p>Both paths use a live credential check. Pick the one that matches how your application identifies students.</p>
          </div>
          <div className={styles.pathGrid}>
            <article className={styles.pathCard}>
              <div className={styles.pathIcon}><Fingerprint size={27} strokeWidth={1.7} aria-hidden="true" /></div>
              <p className={styles.pathTag}>No wallet required</p>
              <h3>Sign in with StudentProof</h3>
              <p>Send students through Google sign-in and consent. Your server verifies a signed assertion with an active-status boolean and an app-specific student ID.</p>
              <ul>
                <li>OAuth authorization code + PKCE</li>
                <li>Ed25519 assertion and public JWKS</li>
                <li>Student email and wallet stay private</li>
              </ul>
              <div className={styles.pathLinks}>
                <a href="#oauth-apps">Register an app <ArrowRight size={16} aria-hidden="true" /></a>
                <a href="#oauth-flow">Read the flow</a>
              </div>
            </article>
            <article className={styles.pathCard}>
              <div className={styles.pathIcon}><Wallet size={27} strokeWidth={1.7} aria-hidden="true" /></div>
              <p className={styles.pathTag}>For wallet-enabled apps</p>
              <h3>Verify a wallet address</h3>
              <p>Use a server-side API key to ask whether a wallet currently holds a valid StudentProof credential. The response is a boolean.</p>
              <ul>
                <li>GET /api/verify with an API key</li>
                <li>Live onchain status check</li>
                <li>Your app supplies the wallet address</li>
              </ul>
              <div className={styles.pathLinks}>
                <a href="#api-keys">Get an API key <ArrowRight size={16} aria-hidden="true" /></a>
                <a href="#wallet-verification">Read the API guide</a>
              </div>
            </article>
          </div>
        </section>

        <section id="developer-workspace" className={styles.section} aria-labelledby="workspace-title">
          <div className={styles.sectionIntro}>
            <p className={styles.eyebrow}>Set up</p>
            <h2 id="workspace-title">Developer tools</h2>
            <p>Register an OAuth application, manage API keys, and keep your secrets on your server.</p>
          </div>
          <div className={styles.workspaceStack}>
            {businessId && accessPanel}
            <div id="oauth-apps"><DeveloperOAuthPanel businessId={businessId} /></div>
            <div id="api-keys">{businessId ? <DeveloperKeysPanel /> : accessPanel}</div>
          </div>
        </section>

        <section id="oauth-guide" className={styles.section} aria-labelledby="oauth-guide-title">
          <div className={styles.sectionIntro}>
            <p className={styles.eyebrow}>Integration guide</p>
            <h2 id="oauth-guide-title">Walletless OAuth</h2>
            <p>From authorization to a verified assertion. Code samples include a copy action for use in your own project.</p>
          </div>
          <div className={styles.docsStack}><SdkOAuthDocs /></div>
        </section>

        <section id="api-reference" className={styles.section} aria-labelledby="api-reference-title">
          <div className={styles.sectionIntro}>
            <p className={styles.eyebrow}>API reference</p>
            <h2 id="api-reference-title">Wallet verification</h2>
            <p>Check credential status from your backend, handle failures safely, and keep your API key private.</p>
          </div>
          <div className={styles.docsStack}><SdkEndpointDocs /></div>
        </section>

        <div className={styles.supportingSections}>
          <CredentialsExplained />
          <AgentIntegrationPrompt />
        </div>
      </div>
    </main>
  );
}
