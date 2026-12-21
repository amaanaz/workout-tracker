'use client'

import { useState } from 'react'
import { X, ImageIcon } from 'lucide-react'
import { motion } from 'framer-motion'

interface GifModalProps {
  gifFile: string
  name: string
  onClose: () => void
}

export function GifModal({ gifFile, name, onClose }: GifModalProps) {
  const [imgError, setImgError] = useState(false)

  const safeName = name ?? 'Exercise'
  const safeGifFile = gifFile ?? ''

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />

      {/* Modal */}
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        className="relative w-full max-w-md bg-card rounded-2xl overflow-hidden border border-border shadow-2xl"
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <h3 className="font-display font-semibold text-sm">{safeName}</h3>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-secondary hover:bg-secondary/80 flex items-center justify-center transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* GIF Content */}
        <div className="relative aspect-[4/3] bg-secondary/30">
          {!imgError && safeGifFile ? (
            <img
              src={`gifs/${safeGifFile}`}
              alt={`${safeName} demonstration`}
              className="w-full h-full object-contain"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3">
              <div className="w-20 h-20 rounded-2xl bg-secondary flex items-center justify-center">
                <ImageIcon className="w-10 h-10 text-muted-foreground/40" />
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-muted-foreground">{safeName}</p>
                <p className="text-xs text-muted-foreground/60 mt-1">
                  Add a GIF file named <span className="font-mono text-primary/70">{safeGifFile || 'exercise.gif'}</span>
                </p>
                <p className="text-xs text-muted-foreground/40 mt-0.5">to the /gifs/ folder</p>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}
