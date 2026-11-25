"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import styles from "./ProofOfStudentCard.module.css";

type ProofOfStudentCardProps = {
  issuedAt?: string;
  expiresAt?: string;
  className?: string;
  autoFlip?: boolean;
};

export function ProofOfStudentCard({
  issuedAt = "dd/mm/yy",
  expiresAt = "dd/mm/yy",
  className,
  autoFlip = true,
}: ProofOfStudentCardProps) {
  const [showBack, setShowBack] = useState(false);

  useEffect(() => {
    if (!autoFlip) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) return;

    const interval = window.setInterval(() => {
      setShowBack((current) => !current);
    }, 2000);

    return () => window.clearInterval(interval);
  }, [autoFlip]);

  return (
    <button
      type="button"
      className={`${styles.card}${showBack ? ` ${styles.backSide}` : ""}${className ? ` ${className}` : ""}`}
      onClick={() => setShowBack((current) => !current)}
      aria-label={showBack ? "Show front of Proof of Student card" : "Show back of Proof of Student card"}
      aria-pressed={showBack}
    >
      <span className={styles.mark} aria-hidden="true">
        <Image className={styles.frontMark} src="/figma-home/credential-mark.svg" alt="" width={250} height={156} />
        <Image className={styles.backMark} src="/figma-home/credential-back-mark.svg" alt="" width={100} height={63} />
      </span>
      <span className={styles.title}>Proof&nbsp; of&nbsp; Student</span>
      <span className={styles.backBorder} aria-hidden="true" />
      <span className={styles.details} aria-hidden={!showBack}>
        <span className={styles.dateRow}><span>Issued:-</span><span>{issuedAt}</span></span>
        <span className={styles.dateRow}><span>Expires:-</span><span>{expiresAt}</span></span>
      </span>
    </button>
  );
}
