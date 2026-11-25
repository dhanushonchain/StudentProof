"use client";

import { LogOut } from "lucide-react";
import { signOut } from "next-auth/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./ProfileMenu.module.css";

export type ProfileMenuUser = {
  name: string;
  image: string | null;
  email?: string;
};

export function ProfileMenu({ user }: { user: ProfileMenuUser }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const initial = user.name.charAt(0).toUpperCase();

  useEffect(() => {
    function closeOnOutsideClick(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  async function logOut() {
    await fetch("/api/activity/logout", { method: "POST" }).catch(() => {});
    await signOut({ callbackUrl: "/" });
  }

  return (
    <div className={styles.container} ref={menuRef}>
      <button
        type="button"
        className={styles.trigger}
        aria-label={`${user.name} account menu`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {user.image ? (
          <span className={styles.photo} style={{ backgroundImage: `url(${user.image})` }} />
        ) : (
          <span className={styles.initial}>{initial}</span>
        )}
      </button>
      {open && (
        <div className={styles.menu} role="menu">
          <div className={styles.identity}>
            <strong>{user.name}</strong>
            {user.email && <span title={user.email}>{user.email}</span>}
          </div>
          <Link href="/dashboard?view=activity" role="menuitem" className={styles.menuLink} onClick={() => setOpen(false)}>
            Activity
          </Link>
          <button type="button" role="menuitem" className={styles.logout} onClick={() => void logOut()}>
            <LogOut size={16} aria-hidden="true" /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
