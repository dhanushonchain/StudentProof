"use client";

import Image from "next/image";
import Link from "next/link";
import styles from "./ProofOfStudentButton.module.css";

type ProofOfStudentButtonProps =
  | { onClick: () => void; href?: never }
  | { href: string; onClick?: never };

export function ProofOfStudentButton(props: ProofOfStudentButtonProps) {
  const content = (
    <>
      <Image
        src="/figma-home/proof-button.svg"
        alt=""
        width={185}
        height={40}
        className={styles.background}
        aria-hidden="true"
      />
      <span className={styles.label}>Proof of Student</span>
      <span className={styles.arrow} aria-hidden="true">
        <Image src="/figma-home/button-arrow.svg" alt="" width={21} height={14.7279} />
      </span>
    </>
  );

  if (props.onClick) {
    return (
      <button type="button" className={styles.action} onClick={props.onClick} aria-label="View Proof of Student credential">
        {content}
      </button>
    );
  }

  return <Link href={props.href} className={styles.action} aria-label="View Proof of Student credential">{content}</Link>;
}
