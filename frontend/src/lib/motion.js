// Shared Framer Motion settings. Keeps timing consistent across the site.
export const ease = [0.2, 0, 0, 1]

export const fadeUp = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.2 },
  transition: { duration: 0.45, ease },
}
