import type { Transition, Variants } from 'motion/react'

/** Spring presets tuned to feel like iOS. */
export const spring = {
  /** Default UI spring: quick, no bounce to speak of. */
  ui: { type: 'spring', stiffness: 520, damping: 42, mass: 0.9 } as Transition,
  /** Sliding pills and thumbs: a touch of overshoot. */
  pill: { type: 'spring', stiffness: 420, damping: 34, mass: 0.8 } as Transition,
  /** Sheets and big surfaces. */
  sheet: { type: 'spring', stiffness: 300, damping: 34, mass: 1 } as Transition,
  /** The island toast: bouncy morph. */
  island: { type: 'spring', stiffness: 380, damping: 26, mass: 0.9 } as Transition,
  soft: { type: 'spring', stiffness: 180, damping: 26 } as Transition,
}

export const ease = [0.22, 1, 0.36, 1] as const

/** Page entrance: content rises out of a slight blur. */
export const page: Variants = {
  initial: { opacity: 0, y: 14, filter: 'blur(8px)' },
  enter: {
    opacity: 1,
    y: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.55, ease, staggerChildren: 0.045, delayChildren: 0.04 },
    // A leftover filter would make the page the containing block for fixed bars.
    transitionEnd: { filter: 'none' },
  },
  exit: { opacity: 0, y: -8, filter: 'blur(6px)', transition: { duration: 0.22, ease } },
}

/** Child of a staggered container. */
export const rise: Variants = {
  initial: { opacity: 0, y: 16, scale: 0.985 },
  enter: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.6, ease } },
}

export const listParent: Variants = {
  initial: {},
  enter: { transition: { staggerChildren: 0.03 } },
}
export const listItem: Variants = {
  initial: { opacity: 0, y: 8 },
  enter: { opacity: 1, y: 0, transition: { duration: 0.42, ease } },
}
