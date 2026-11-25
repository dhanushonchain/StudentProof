import Link from "next/link";
import { ArrowRight, Check, Fingerprint, LockKeyhole, ShieldCheck, Wallet } from "lucide-react";
import styles from "./DocsContent.module.css";

const steps = [
  ["01", "Sign in with Google", "Your Google account identifies your StudentProof account. StudentProof derives a wallet address for you; no wallet connection is needed."],
  ["02", "Open the university portal", "Start verification from your dashboard, then sign in to the University of Mumbai SAMARTH portal through Reclaim."],
  ["03", "Verify the proof", "StudentProof checks the signed Reclaim proof against its configured SAMARTH provider and records the result."],
  ["04", "Receive your credential", "The authorized minter issues a nontransferable credential on Avalanche Fuji. If minting is delayed, you can retry without repeating the proof."],
] as const;

const questions = [
  ["Do I need a university email address?", "No. Google sign-in identifies your StudentProof account; verification through the supported university portal establishes the proof. A Google email alone does not prove enrollment."],
  ["Which universities are supported?", "The current verification flow uses one Reclaim provider for the University of Mumbai SAMARTH portal. Other universities are not available through this flow yet."],
  ["What exactly does the proof establish?", "StudentProof verifies a signed proof from its configured Reclaim provider. The app does not separately check an active-enrollment flag, PRN, college affiliation, or academic year. The precise fields returned by the current provider still need confirmation against a current proof."],
  ["When does my credential expire?", "One year after issuance. The contract owner can revoke it sooner. Graduation or leaving university does not automatically revoke it."],
  ["Can I reuse my credential?", "Yes. An integrated app can request your current status through the OAuth SDK or check a known wallet address with the API. A valid existing credential does not require a new Reclaim proof for each app."],
  ["Can I transfer my credential?", "No. The contract blocks transfers and approvals. Recovery after changing Google accounts or the server wallet secret is not implemented."],
] as const;

export default function DocsContent() {
  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <section className={styles.hero} aria-labelledby="docs-title">
          <div>
            <p className={styles.eyebrow}>StudentProof documentation</p>
            <h1 id="docs-title">A clearer way to prove you&apos;re a student.</h1>
            <p className={styles.heroLead}>Understand how verification works, what your credential means, and how another application can check it.</p>
            <div className={styles.heroActions}>
              <a className={styles.primaryAction} href="#student-journey">How verification works <ArrowRight size={17} aria-hidden="true" /></a>
              <Link className={styles.secondaryAction} href="/sdk">Developer guide <ArrowRight size={17} aria-hidden="true" /></Link>
            </div>
            <p className={styles.heroNote}>Current verification supports the University of Mumbai SAMARTH portal and issues credentials on Avalanche Fuji testnet.</p>
          </div>
          <div className={styles.heroVisual} aria-label="StudentProof verification sequence">
            <div className={styles.visualHeader}><span className={styles.visualDot} />How a proof becomes a credential</div>
            <div className={styles.visualSteps}>
              <div><Fingerprint size={20} aria-hidden="true" /><span>Google account</span><Check size={16} aria-hidden="true" /></div>
              <div><ShieldCheck size={20} aria-hidden="true" /><span>SAMARTH proof</span><Check size={16} aria-hidden="true" /></div>
              <div><Wallet size={20} aria-hidden="true" /><span>Fuji credential</span><Check size={16} aria-hidden="true" /></div>
            </div>
            <p className={styles.visualFooter}>Credential validity is checked again when an application requests your status.</p>
          </div>
        </section>

        <nav className={styles.sectionNav} aria-label="Documentation sections">
          <a href="#overview">Overview</a><a href="#student-journey">Student journey</a><a href="#credential">Credential</a><a href="#privacy">Privacy</a><a href="#questions">Questions</a>
        </nav>

        <section id="overview" className={styles.section} aria-labelledby="overview-title">
          <div className={styles.sectionIntro}><p className={styles.eyebrow}>Start here</p><h2 id="overview-title">One credential, more than one use.</h2><p>StudentProof separates proving your status at a university portal from sharing that status with an application later.</p></div>
          <div className={styles.overviewGrid}>
            <article className={styles.overviewCard}><span className={styles.iconBox}><ShieldCheck size={25} aria-hidden="true" /></span><h3>For students</h3><p>Complete the supported verification flow, then see your credential and its expiry date in your dashboard.</p><Link href="/dashboard">Open student dashboard <ArrowRight size={16} aria-hidden="true" /></Link></article>
            <article className={styles.overviewCard}><span className={styles.iconBox}><Fingerprint size={25} aria-hidden="true" /></span><h3>For applications</h3><p>Ask for a current student-status result through the OAuth SDK, or check a known wallet address with an API key.</p><Link href="/sdk">Explore integrations <ArrowRight size={16} aria-hidden="true" /></Link></article>
          </div>
        </section>

        <section id="student-journey" className={styles.section} aria-labelledby="journey-title">
          <div className={styles.sectionIntro}><p className={styles.eyebrow}>The student journey</p><h2 id="journey-title">From sign-in to proof.</h2><p>Verification and minting are separate steps. A valid proof can be recorded even if the chain transaction needs another attempt.</p></div>
          <ol className={styles.timeline}>{steps.map(([number, title, description]) => <li key={number}><span className={styles.stepNumber}>{number}</span><div><h3>{title}</h3><p>{description}</p></div></li>)}</ol>
        </section>

        <section id="credential" className={styles.section} aria-labelledby="credential-title">
          <div className={styles.sectionIntro}><p className={styles.eyebrow}>Credential basics</p><h2 id="credential-title">What “valid” means.</h2><p>A wallet is valid when the contract reports at least one currently valid StudentProof credential.</p></div>
          <div className={styles.factGrid}>
            <div><Wallet size={22} aria-hidden="true" /><h3>Wallet-bound</h3><p>The contract does not allow the credential to be transferred.</p></div>
            <div><ShieldCheck size={22} aria-hidden="true" /><h3>One-year lifetime</h3><p>Each newly issued credential expires one year after issuance.</p></div>
            <div><LockKeyhole size={22} aria-hidden="true" /><h3>Revocable</h3><p>The contract owner can revoke a credential before it expires.</p></div>
          </div>
          <p className={styles.note}><strong>Current limitation</strong> Graduation or leaving a university does not automatically revoke a credential. Recheck and revocation policy for those cases remain open decisions.</p>
        </section>

        <section id="privacy" className={styles.section} aria-labelledby="privacy-title">
          <div className={styles.sectionIntro}><p className={styles.eyebrow}>Information boundaries</p><h2 id="privacy-title">What another app sees.</h2><p>The two integration methods share different information. Choose the flow that fits what your app already knows.</p></div>
          <div className={styles.privacyRows}>
            <div><strong>OAuth + SDK</strong><p>A short-lived signed status boolean and an identifier unique to that application. The assertion contains no student email, wallet address, or university details.</p></div>
            <div><strong>Wallet API</strong><p>The application supplies a wallet address and receives a current <code>{'{ "valid": true | false }'}</code> result. The address is visible to the application using this path.</p></div>
            <div><strong>Onchain record</strong><p>The wallet address, provider ID, issue time, expiry time, and revocation status are public on Avalanche Fuji. Email and Google account details are not placed in the credential contract.</p></div>
          </div>
        </section>

        <section id="questions" className={styles.section} aria-labelledby="questions-title">
          <div className={styles.sectionIntro}><p className={styles.eyebrow}>Common questions</p><h2 id="questions-title">Good to know before you start.</h2></div>
          <div className={styles.faqList}>{questions.map(([question, answer]) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div>
        </section>

        <div className={styles.endCard}><div><p className={styles.eyebrow}>Build with StudentProof</p><h2>Ready to add student verification?</h2><p>See the OAuth SDK, wallet API, and developer tools in one place.</p></div><Link href="/sdk">View SDK guide <ArrowRight size={17} aria-hidden="true" /></Link></div>
      </div>
    </div>
  );
}
