"use client";

import { motion, type HTMLMotionProps } from "framer-motion";

export function Reveal({ children, className, delay = 0 }: HTMLMotionProps<"div"> & { delay?: number }) {
  return <motion.div className={className} initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.14 }} transition={{ duration: 0.62, delay, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>;
}
