import { motion } from 'framer-motion'

const dots = [0, 1, 2]

export default function Spinner({ label = 'Loading' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-12">
      <div className="flex gap-2">
        {dots.map((i) => (
          <motion.span
            key={i}
            className="block w-2.5 h-2.5 rounded-full bg-primary"
            animate={{ y: [0, -10, 0], opacity: [0.4, 1, 0.4] }}
            transition={{
              duration: 0.8,
              repeat: Infinity,
              delay: i * 0.15,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>
      {label && (
        <p className="font-body text-body-md text-on-surface-variant">{label}</p>
      )}
    </div>
  )
}
