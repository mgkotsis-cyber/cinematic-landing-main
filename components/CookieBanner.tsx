"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import styles from "./CookieBanner.module.css";

const COOKIE_KEY = "cookie_consent";

type ConsentValue = "accepted" | "rejected";

export default function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const existingConsent = window.localStorage.getItem(COOKIE_KEY);
      if (!existingConsent) {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  const setConsent = (value: ConsentValue) => {
    try {
      window.localStorage.setItem(COOKIE_KEY, value);
    } catch {
      // Ignore storage failures and still hide the banner for this session.
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <section className={styles.root} aria-label="Cookie consent">
      <div className={styles.banner}>
        <p className={styles.text}>
          Χρησιμοποιούμε cookies για βελτίωση της εμπειρίας σου. Δες την{" "}
          <Link className={styles.link} href="/cookie-policy">
            Πολιτική Cookies
          </Link>
          .
        </p>
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.reject}
            onClick={() => setConsent("rejected")}
          >
            Απόρριψη
          </button>
          <button
            type="button"
            className={styles.accept}
            onClick={() => setConsent("accepted")}
          >
            Αποδοχή
          </button>
        </div>
      </div>
    </section>
  );
}
