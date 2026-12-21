'use client'

import { motion } from 'framer-motion'

interface ProgressBarProps {
  completed: number
  total: number
}

export function ProgressBar({ completed, total }: ProgressBarProps) {
  const safeTotal = total ?? 1
  const safeCompleted = completed ?? 0
  const percentage = safeTotal > 0 ? Math.round((safeCompleted / safeTotal) * 100) : 0

  return (
    <div className="w-full">
      <div className="w-full h-2.5 rounded-full bg-secondary overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-primary to-orange-400"
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        />
      </div>
    </div>
  )
}
