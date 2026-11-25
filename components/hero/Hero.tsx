"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LoginModal } from "@/app/login/LoginModal";
import type { ProfileMenuUser } from "@/components/profile-menu/profile-menu";
import { DashNavigation } from "@/components/nav-bar/dash-nav-bar";
import { ProofOfStudentCard } from "@/components/proof-of-student-card/ProofOfStudentCard";
import { WebsiteNav } from "@/components/website-nav/WebsiteNav";
import styles from "./Hero.module.css";

const asset = (name: string) => `/figma-home/${name}.svg`;
const exampleEmails = ["anymail@gmail.com", "anymail@clg.edu" ,"dhanush@gmail.com", "dhanush@clg.edu"];

const steps = [
  { number: "01", title: "Sign in", description: "Use your personal or university Google account." },
  { number: "02", title: "Verify Enrollment", description: "Securely authenticate through your university portal." },
  { number: "03", title: "Get Your Proof", description: <>Receive a reusable student credential powered by <span className={styles.avalancheText}>Avalanche</span>.</> },
];

const benefits = [
  { eyebrow: "01 / LESS FRICTION", title: "No Paperwork", description: "Verify without uploading student IDs or enrollment documents." },
  { eyebrow: "02 / MORE ACCESS", title: "Any Google Account", description: "No university-issued .edu email required." },
  { eyebrow: "03 / ONE PROOF", title: "Verify Once", description: "Verify your enrollment once and reuse your active credential across participating applications." },
  { eyebrow: "04 / YOUR PRIVACY", title: "Privacy First", description: "Applications receive your verification status without needing your student ID or university enrollment details." },
];

const attributes = [
  { title: "Non-transferable", description: "Bound to the student's assigned wallet." },
  { title: "Reusable", description: "Accepted by participating applications." },
  { title: "Time-limited", description: "Valid for one year from issuance." },
  { title: "On Avalanche", description: "Credential status recorded on Fuji testnet.", highlightAvalanche: true },
];

export default function PrismaHero({ user = null }: { user?: ProfileMenuUser | null }) {
  const [showLogin, setShowLogin] = useState(false);
  const [exampleEmailIndex, setExampleEmailIndex] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setExampleEmailIndex((current) => (current + 1) % exampleEmails.length);
    }, 1000);

    return () => window.clearInterval(interval);
  }, []);

  // Preserve developer callbacks and open sign-in after navigating from a public page.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("sdk") === "1") {
      window.location.replace("/sdk");
      return;
    }
    if (url.searchParams.get("verify") !== "1") return;
    url.searchParams.delete("verify");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    const timer = window.setTimeout(() => setShowLogin(true), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const verificationAction = user ? () => { window.location.href = "/dashboard"; } : () => setShowLogin(true);

  return (
    <>
      {showLogin && <LoginModal onClose={() => setShowLogin(false)} />}

      <main className={styles.home}>
        {user ? <DashNavigation context="home" user={user} /> : <WebsiteNav onProofClick={() => document.getElementById("student-credential-preview")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })} />}

        <section className={styles.hero} aria-labelledby="home-heading">
          <div className={styles.heroInner}>
            <div className={styles.heroCopy}>
              <h1 id="home-heading">Student Verification, Without Paperwork.</h1>
              <p className={styles.heroLead}>Verify your enrollment directly through your university portal and receive a reusable credential built on <span className={styles.avalancheText}>Avalanche</span>.</p>
              <p className={styles.heroSupport}>Use any Google account, <span className={styles.exampleEmail}>{exampleEmails[exampleEmailIndex]}</span></p>
              <div className={styles.heroActions}>
                <button type="button" className={styles.buttonPrimary} onClick={verificationAction}>Verify Student Status</button>
                <Link href="/sdk" className={styles.buttonOutline}>For Developers</Link>
              </div>
            </div>
            <div className={styles.heroGraphic}>
              <ProofOfStudentCard />
            </div>
          </div>
        </section>

        <div className={styles.attribution}>Built on&nbsp;<span className={styles.avalancheText}>Avalanche</span></div>

        <section className={styles.stepsSection} aria-labelledby="steps-heading">
          <div className={styles.sectionInner}>
            <h2 id="steps-heading">Verification just got Simpler &amp; Easier</h2>
            <p className={styles.stepsSubheading}>With Just 3 Steps</p>
            <ol className={styles.stepGrid}>
              {steps.map((step) => (
                <li key={step.number} className={styles.stepCard}>
                  <span className={styles.stepNumber}>{step.number}</span>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className={styles.benefitsSection} id="why-studentproof" aria-labelledby="benefits-heading">
          <div className={styles.sectionInner}>
            <h2 id="benefits-heading">Student Verification, Reimagined.</h2>
            <p className={styles.sectionSubtitle}>Less paperwork. More privacy. One reusable proof.</p>
            <div className={styles.benefitsGrid}>
              {benefits.map((benefit) => (
                <article key={benefit.eyebrow} className={styles.benefitCard}>
                  <span>{benefit.eyebrow}</span>
                  <h3>{benefit.title}</h3>
                  <p>{benefit.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.credentialSection} id="student-credential-preview" aria-labelledby="credential-heading">
          <div className={styles.credentialInner}>
            <div className={styles.credentialPreview}><ProofOfStudentCard /></div>
            <div className={styles.credentialDetails}>
              <h2 id="credential-heading">Your Student Status. Verified.</h2>
              <p className={styles.sectionSubtitle}>One credential. Multiple applications.</p>
              <dl className={styles.attributeGrid}>
                {attributes.map((attribute) => (
                  <div key={attribute.title}>
                    <dt>{attribute.highlightAvalanche ? <>On <span className={styles.avalancheText}>Avalanche</span></> : attribute.title}</dt>
                    <dd>{attribute.description}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>

        <section className={styles.developerSection} aria-labelledby="developer-heading">
          <div className={styles.developerInner}>
            <div className={styles.developerCopy}>
              <h2 id="developer-heading">Student Verification, Built Into Your App.</h2>
              <p>Integrate reusable student verification without handling university credentials or sensitive enrollment information.</p>
              <div className={styles.techLabels}><span>REST API</span><span>OAuth + PKCE</span><span>Reusable Credentials</span></div>
              <Link href="/sdk" className={styles.textAction}>Explore Developer SDK →</Link>
            </div>
            <div className={styles.terminal} aria-label="Illustrative StudentProof API request and response">
              <div className={styles.terminalHeader}>
                <Image src={asset("window-controls")} alt="" width={42} height={10} />
                <span>studentproof — terminal</span>
              </div>
              <div className={styles.terminalBody}>
                <span className={styles.terminalCaption}>ILLUSTRATIVE REQUEST &amp; RESPONSE</span>
                <pre><span className={styles.green}>$</span> curl <span className={styles.lightBlue}>-X GET</span> \<br />  <span className={styles.lightBlue}>&quot;https://studentproof.app/api/verify?wallet=0x...&quot;</span> \<br />  <span className={styles.lightBlue}>-H</span> &quot;x-api-key: <span className={styles.muted}>YOUR_API_KEY</span>&quot;<br /><br /><span className={styles.muted}>&gt; Verifying student credential...</span><br /><br />&#123;<br />  <span className={styles.lightBlue}>&quot;valid&quot;</span>: <span className={styles.green}>true</span><br />&#125;<br /><br /><span className={styles.green}>✓ Student verified</span></pre>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.universitySection} aria-labelledby="university-heading">
          <div className={styles.sectionInner}>
            <h2 id="university-heading">Starting With Mumbai. Built for Everywhere.</h2>
            <p>StudentProof currently supports verification through the University of Mumbai&apos;s student portal. Support for other universities is a future goal.</p>
            <div className={styles.universityRow}><strong>University of Mumbai</strong><span>✓&nbsp; Supported</span></div>
            <span className={styles.universityRequest} title="University requests are not available yet">Request Your University → <small>Coming soon</small></span>
          </div>
        </section>

        <section className={styles.finalCta} aria-labelledby="final-heading">
          <h2 id="final-heading">Your Student Status Deserves Better Proof.</h2>
          <p>Verify once. Prove anywhere.</p>
          <button type="button" className={styles.buttonWhite} onClick={verificationAction}>Get Verified →</button>
        </section>

        <footer className={styles.footer}>
          <div className={styles.footerTop}>
            <div className={styles.footerIdentity}>
              <Link href="/" aria-label="StudentProof home"><Image src={asset("logo-mark")} alt="" width={50} height={31} /><strong>StudentProof</strong></Link>
              <p>Student Verification, Without Paperwork</p>
            </div>
            <div className={styles.footerNavigation}>
              <div className={styles.footerLinks}>
                <Link href="/docs">Docs</Link>
                <a href="#why-studentproof">About Us</a>
                <Link href="/sdk">Developer</Link>
                <Link href="/sdk">SDK</Link>
              </div>
              <div className={styles.socialIcons}>
                <a href="https://x.com/StudentProofapp" target="_blank" rel="noopener noreferrer" aria-label="StudentProof on X"><Image src={asset("footer-twitter")} alt="" width={24} height={24} /></a>
                <a href="https://www.instagram.com/studentproof.app"><Image src={asset("footer-instagram")} alt="" width={24} height={24} /></a>
                <span title="LinkedIn link coming soon"><Image src={asset("footer-linkedin")} alt="" width={24} height={24} /></span>
              </div>
              <a className={styles.contactLink} href="mailto:getstudentproof@gmail.com">Contact us: getstudentproof@gmail.com</a>
            </div>
          </div>
          <div className={styles.footerDivider} />
          <p className={styles.footerBottom}>Built on <span className={styles.avalancheText}>Avalanche</span></p>
        </footer>
      </main>
    </>
  );
}
