"use client";

import Image from "next/image";
import Link from "next/link";
import { ProofOfStudentButton } from "@/components/proof-of-student-button/ProofOfStudentButton";
import styles from "./WebsiteNav.module.css";

export function WebsiteNav({ onProofClick }: { onProofClick?: () => void }) {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.logo} aria-label="StudentProof home">
        <Image src="/figma-home/logo-mark.svg" alt="" width={50} height={31} priority />
      </Link>

      <nav className={styles.navigation} aria-label="Main navigation">
        <Link href="/sdk" className={styles.navLink}>SDK</Link>
        <Link href="/docs" className={styles.navLink}>Docs</Link>
        {onProofClick ? <ProofOfStudentButton onClick={onProofClick} /> : <ProofOfStudentButton href="/#student-credential-preview" />}
      </nav>
    </header>
  );
}
