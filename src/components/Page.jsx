import { motion } from 'framer-motion'

export default function Page({ title, subtitle, children, className = '' }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
      className={`max-w-[1000px] px-7 pb-7 pt-2.5 ${className}`}
    >
      <header>
        <h2 className="text-[26px] tracking-[-0.01em]">{title}</h2>
        <p className="mt-1.5 text-[13px] text-muted">{subtitle}</p>
      </header>
      {children}
    </motion.section>
  )
}
