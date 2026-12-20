"use client";

import { motion, MotionConfig } from "motion/react";

/**
 * Rises into place the first time it scrolls into view. Off for visitors who
 * ask for less motion (MotionConfig "user"), who see it where it ends.
 */
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className={className}
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "0px 0px -60px 0px" }}
        transition={{ duration: 0.45, delay, ease: [0.2, 0, 0, 1] }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}

/** The line joining the steps, drawn from the first to the last as it comes into view. */
export function DrawnLine({ className }: { className?: string }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        aria-hidden="true"
        className={className}
        style={{ transformOrigin: "left center" }}
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, margin: "0px 0px -80px 0px" }}
        transition={{ duration: 1, delay: 0.2, ease: [0.2, 0, 0, 1] }}
      />
    </MotionConfig>
  );
}
