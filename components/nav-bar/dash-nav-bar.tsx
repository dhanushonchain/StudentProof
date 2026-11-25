"use client";

import Image from "next/image";
import Link from "next/link";
import { ProfileMenu, type ProfileMenuUser } from "@/components/profile-menu/profile-menu";
import styles from "./DashboardNav.module.css";

export type DashSection = "home" | "wallet" | "activity";
export type StudentNavContext = "home" | "dashboard" | "other";

export function DashNavigation({
  context,
  currentSection,
  user,
}: {
  context: StudentNavContext;
  currentSection?: DashSection;
  user: ProfileMenuUser;
}) {
  const onDashboard = context === "dashboard";

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href={onDashboard ? "/dashboard" : "/"} className={styles.brand} aria-label={onDashboard ? "Student dashboard" : "StudentProof home"}>
          <Image src="/figma-home/logo-mark.svg" alt="" width={50} height={31} priority />
        </Link>

        <nav className={styles.navigation} aria-label="Dashboard navigation">
          <Link href={onDashboard ? "/" : "/dashboard"} className={styles.link}>
            {onDashboard ? "Home" : "Dashboard"}
          </Link>
          <Link href="/dashboard?view=wallet" className={styles.link} aria-current={currentSection === "wallet" ? "page" : undefined}>Wallet</Link>
          <Link href="/docs" className={styles.link}>DOCS</Link>
        </nav>
        <ProfileMenu user={user} />
      </div>
    </header>
  );
}
