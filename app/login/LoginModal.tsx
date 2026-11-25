"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import Link from "next/link";
import LoginButton from "@/app/api/auth/LoginButton";
import styles from "./LoginModal.module.css";

export const LoginModal = ({ onClose }: { onClose: () => void }) => {
  return (
    <AnimatePresence>
      <motion.div
        key="modal-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        className={styles.backdrop}
        onClick={onClose}
      >
        <motion.div
          key="modal-card"
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 16 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className={styles.card}
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-login-title"
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            onClick={onClose}
            className={styles.close}
            aria-label="Close sign in"
          >
            <X aria-hidden="true" size={18} strokeWidth={2} />
          </button>

          <div className={styles.wordmark}>StudentProof</div>

          <div className={styles.introduction}>
            <p className={styles.step}>STEP 1 OF 2&nbsp; / &nbsp;SIGN IN</p>
            <h2 id="student-login-title" className={styles.heading}>
              Verify your Student<br className={styles.desktopBreak} /> Identity
            </h2>
            <p className={styles.description}>
              Sign in with Google, then confirm your enrollment through your
              university portal. Your reusable student proof is issued after
              verification.
            </p>
          </div>

          <LoginButton />

          <p className={styles.notice}>
            By continuing you agree to our{" "}
            <Link href="/terms">Terms</Link> and{" "}
            <Link href="/privacy">Privacy Policy</Link>.
          </p>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default LoginModal;
