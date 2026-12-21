'use client'

import { useState } from 'react'
import { Check, Info, ImageIcon } from 'lucide-react'
import { motion } from 'framer-motion'

interface Exercise {
  id: string
  name: string
  sets: number
  reps: number
  gifFile: string
  notes?: string
}

interface ExerciseCardProps {
  exercise: Exercise
  completed: boolean
  onToggle: () => void
  onGifClick: () => void
}

// Notes in the plan data start with a category word (e.g. "Warm-up. ...").
const CATEGORY_STYLES: Record<string, string> = {
  'Warm-up': 'bg-amber-400/10 text-amber-400',
  Gentle: 'bg-sky-400/10 text-sky-400',
  Strength: 'bg-rose-400/10 text-rose-400',
  Balance: 'bg-violet-400/10 text-violet-400',
  Mobility: 'bg-teal-400/10 text-teal-400',
  Stamina: 'bg-emerald-400/10 text-emerald-400',
  'Cool-down': 'bg-indigo-400/10 text-indigo-400',
}

export function ExerciseCard({ exercise, completed, onToggle, onGifClick }: ExerciseCardProps) {
  const [imgError, setImgError] = useState(false)
  const [showNotes, setShowNotes] = useState(false)

  const name = exercise?.name ?? 'Exercise'
  const sets = exercise?.sets ?? 0
  const reps = exercise?.reps ?? 0
  const gifFile = exercise?.gifFile ?? ''
  const notes = exercise?.notes ?? ''
  const category = (notes.split('.')[0] ?? '').trim()
  const categoryStyle = CATEGORY_STYLES[category]
  // reps of 1 marks a timed exercise; the duration lives in the notes.
  const repsLabel = reps === 1 ? 'timed' : `${reps} reps`
  const setsLabel = sets === 1 ? 'set' : 'sets'

  return (
    <div
      className={`relative rounded-xl border transition-all duration-200 overflow-hidden ${
        completed
          ? 'bg-primary/5 border-primary/30'
          : 'bg-card border-border hover:border-primary/20'
      }`}
    >
      <div className="flex gap-3 p-3">
        {/* GIF / Placeholder */}
        <button
          onClick={onGifClick}
          className="relative w-20 h-20 flex-shrink-0 rounded-lg overflow-hidden bg-secondary/50 hover:ring-2 hover:ring-primary/30 transition-all group"
          aria-label={`View demo for ${name}`}
        >
          {!imgError && gifFile ? (
            <img
              src={`gifs/${gifFile}`}
              alt={`${name} demo`}
              className="w-full h-full object-cover"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-1">
              <ImageIcon className="w-6 h-6 text-muted-foreground/50" />
              <span className="text-[9px] text-muted-foreground/40 text-center leading-tight px-1 line-clamp-2">
                {name}
              </span>
            </div>
          )}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
            <span className="text-white text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity">
              View
            </span>
          </div>
        </button>

        {/* Details */}
        <div className="flex-1 min-w-0 flex flex-col justify-center">
          <div className="flex items-center gap-2 mb-1 min-w-0">
            <h3 className={`font-semibold text-sm leading-tight transition-colors truncate ${
              completed ? 'text-primary line-through decoration-primary/40' : 'text-foreground'
            }`}>
              {name}
            </h3>
            {categoryStyle && (
              <span className={`flex-shrink-0 text-[9px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded ${categoryStyle}`}>
                {category}
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground font-mono">
            {sets} {setsLabel} × {repsLabel}
          </p>
          {notes && (
            <button
              onClick={() => setShowNotes(!showNotes)}
              className="flex items-center gap-1 mt-1.5 text-xs text-muted-foreground hover:text-primary transition-colors"
            >
              <Info className="w-3 h-3" />
              <span>{showNotes ? 'Hide notes' : 'Notes'}</span>
            </button>
          )}
        </div>

        {/* Checkbox */}
        <div className="flex items-center">
          <button
            onClick={onToggle}
            aria-label={`Mark ${name} as ${completed ? 'incomplete' : 'complete'}`}
            className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all active:scale-90 ${
              completed
                ? 'bg-primary text-primary-foreground shadow-md shadow-primary/25'
                : 'bg-secondary hover:bg-secondary/80 text-muted-foreground hover:text-foreground'
            }`}
          >
            {completed ? (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              >
                <Check className="w-5 h-5" strokeWidth={3} />
              </motion.div>
            ) : (
              <div className="w-5 h-5 rounded-md border-2 border-muted-foreground/30" />
            )}
          </button>
        </div>
      </div>

      {/* Notes drawer */}
      {showNotes && notes && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          className="px-3 pb-3"
        >
          <p className="text-xs text-muted-foreground bg-secondary/50 rounded-lg px-3 py-2">
            💡 {notes}
          </p>
        </motion.div>
      )}
    </div>
  )
}
