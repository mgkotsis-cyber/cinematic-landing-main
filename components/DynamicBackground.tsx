"use client";

import styles from "./DynamicBackground.module.css";

export default function DynamicBackground() {
  return (
    <div className={styles.container} aria-hidden="true">
      {/* Texture Layer */}
      <div className={styles.noise} />
      
      {/* Ambient Glow Elements */}
      <div className={styles.glowContainer}>
        <div className={styles.blob1} />
        <div className={styles.blob2} />
        <div className={styles.blob3} />
      </div>
    </div>
  );
}
