'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Dumbbell, User, ChevronDown, CheckCircle2, Flag, Trophy } from 'lucide-react'
import { toast } from 'sonner'
import { ExerciseCard } from './exercise-card'
import { ProgressBar } from './progress-bar'
import { GifModal } from './gif-modal'
import { motion, AnimatePresence } from 'framer-motion'

interface Exercise {
  id: string
  name: string
  sets: number
  reps: number
  gifFile: string
  notes?: string
}

interface UserProfile {
  id: string
  name: string
}

type WorkoutPlan = Record<string, Exercise[]>

type PlanId = 'week1' | 'week2' | 'week3' | 'week4'

const DEFAULT_PLAN: PlanId = 'week1'

const PLANS: { id: PlanId; label: string; hint: string }[] = [
  { id: 'week1', label: 'Week 1', hint: 'Full plan, week 1 of 4 \u2014 strength on Sun/Tue/Thu, balance & stamina on Mon/Wed.' },
  { id: 'week2', label: 'Week 2', hint: 'Full plan, week 2 of 4 \u2014 strength on Sun/Tue/Thu, balance & stamina on Mon/Wed.' },
  { id: 'week3', label: 'Week 3', hint: 'Full plan, week 3 of 4 \u2014 strength on Sun/Tue/Thu, balance & stamina on Mon/Wed.' },
  { id: 'week4', label: 'Week 4', hint: 'Full plan, week 4 of 4 \u2014 strength on Sun/Tue/Thu, balance & stamina on Mon/Wed.' },
]

function isValidPlan(value: string): value is PlanId {
  return PLANS.some((p) => p.id === value)
}

function planUrl(userId: string, planId: PlanId): string {
  // Relative URL so the app works at a domain root or under any subdirectory
  // (e.g. GitHub Pages project sites) without rebuilds.
  return `data/${userId}/weeks/${planId}.json`
}

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const
const DAY_LABELS: Record<string, string> = {
  sunday: 'Sun',
  monday: 'Mon',
  tuesday: 'Tue',
  wednesday: 'Wed',
  thursday: 'Thu',
  friday: 'Fri',
  saturday: 'Sat',
}
const DAY_FULL_LABELS: Record<string, string> = {
  sunday: 'Sunday',
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
}

function getTodayDay(): string {
  return DAYS[new Date().getDay()] ?? 'monday'
}

// Completion is stored per user per week (not per day): checks persist for
// the whole week until the week is completed or manually reset.
function weekKey(userId: string, planId: string): string {
  return `workout_${userId}_${planId}_week`
}

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/

export function WorkoutTracker() {
  const [users, setUsers] = useState<UserProfile[]>([])
  const [currentUserId, setCurrentUserId] = useState<string>('')
  const [planId, setPlanId] = useState<PlanId | ''>('')
  const [workoutPlan, setWorkoutPlan] = useState<WorkoutPlan>({})
  const [selectedDay, setSelectedDay] = useState<string>('')
  const [completedExercises, setCompletedExercises] = useState<Record<string, boolean>>({})
  const [modalGif, setModalGif] = useState<{ gifFile: string; name: string } | null>(null)
  const [showWeekComplete, setShowWeekComplete] = useState(false)
  const [loading, setLoading] = useState(true)
  const [userDropdownOpen, setUserDropdownOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  // Mirrors completedExercises synchronously so rapid consecutive toggles
  // never read a stale snapshot and overwrite each other.
  const completedRef = useRef<Record<string, boolean>>({})
  // Guards the auto-advance timer so it fires exactly once per completion.
  const advancingRef = useRef(false)

  useEffect(() => {
    completedRef.current = completedExercises
  }, [completedExercises])

  // Set mounted and initialize from localStorage
  useEffect(() => {
    setMounted(true)
    const savedUser = localStorage.getItem('workout_current_user')
    if (savedUser) {
      setCurrentUserId(savedUser)
    }
    setSelectedDay(getTodayDay())
  }, [])

  // Fetch users
  useEffect(() => {
    if (!mounted) return
    fetch('data/users.json')
      .then((r) => r.json())
      .then((data: any) => {
        const safeData = Array.isArray(data) ? data : []
        setUsers(safeData)
        setCurrentUserId((prev) => {
          if (prev) return prev
          const firstId = safeData[0]?.id ?? 'user1'
          localStorage.setItem('workout_current_user', firstId)
          return firstId
        })
      })
      .catch(() => {
        setUsers([{ id: 'user1', name: 'Baba' }, { id: 'user2', name: 'Mumma' }])
        setCurrentUserId((prev) => prev || 'user1')
      })
  }, [mounted])

  // Load the saved week for the current user (defaults to Week 1)
  useEffect(() => {
    if (!currentUserId || !mounted) return
    const saved = localStorage.getItem(`workout_plan_${currentUserId}`)
    setPlanId(isValidPlan(saved ?? '') ? (saved as PlanId) : DEFAULT_PLAN)
  }, [currentUserId, mounted])

  // Fetch workouts when user or plan changes
  useEffect(() => {
    if (!currentUserId || !planId || !mounted) return
    setLoading(true)
    fetch(`${planUrl(currentUserId, planId)}?v=5`)
      .then((r) => r.json())
      .then((data: any) => {
        setWorkoutPlan(data ?? {})
        setLoading(false)
      })
      .catch(() => {
        setWorkoutPlan({})
        setLoading(false)
      })
  }, [currentUserId, planId, mounted])

  // Load completion state for the current user + week, and purge legacy
  // per-day (date-suffixed) entries from earlier versions of the app.
  useEffect(() => {
    if (!currentUserId || !planId || !mounted) return
    const key = weekKey(currentUserId, planId)
    const saved = localStorage.getItem(key)

    const keysToRemove: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (!k || !k.startsWith(`workout_${currentUserId}_`)) continue
      const last = k.split('_').pop() ?? ''
      if (DATE_KEY_RE.test(last)) keysToRemove.push(k)
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k))

    if (saved) {
      try {
        setCompletedExercises(JSON.parse(saved) ?? {})
      } catch {
        setCompletedExercises({})
      }
    } else {
      setCompletedExercises({})
    }
  }, [currentUserId, planId, mounted])

  // Save completion state for the current user + week
  const saveCompletionState = useCallback(
    (state: Record<string, boolean>) => {
      if (!currentUserId || !planId) return
      localStorage.setItem(weekKey(currentUserId, planId), JSON.stringify(state))
    },
    [currentUserId, planId]
  )

  // --- Day-level stats -----------------------------------------------------
  const todayExercises: Exercise[] = workoutPlan?.[selectedDay] ?? []
  const completedCount = todayExercises.filter((e: Exercise) => completedExercises?.[e?.id]).length
  const totalCount = todayExercises?.length ?? 0
  const allDayDone = totalCount > 0 && completedCount === totalCount

  // --- Week-level stats ----------------------------------------------------
  const weekTotal = DAYS.reduce((sum, day) => sum + (workoutPlan?.[day]?.length ?? 0), 0)
  const validIds = new Set<string>()
  for (const day of DAYS) {
    for (const e of workoutPlan?.[day] ?? []) validIds.add(e.id)
  }
  const weekDone = Object.keys(completedExercises).filter((id) => validIds.has(id)).length
  const allWeekDone = weekTotal > 0 && weekDone === weekTotal

  const isDayDone = (day: string): boolean => {
    const ex = workoutPlan?.[day] ?? []
    return ex.length > 0 && ex.every((e) => completedExercises?.[e.id])
  }

  // --- Auto-advance to the next week when everything is checked ------------
  useEffect(() => {
    if (!mounted || !currentUserId || !planId || !allWeekDone || advancingRef.current) return
    advancingRef.current = true
    setShowWeekComplete(true)
    const timer = setTimeout(() => {
      const idx = PLANS.findIndex((p) => p.id === planId)
      const nextPlan = PLANS[(idx + 1) % PLANS.length]
      setPlanId(nextPlan.id)
      localStorage.setItem(`workout_plan_${currentUserId}`, nextPlan.id)
      // Start the new week with a clean checklist.
      completedRef.current = {}
      setCompletedExercises({})
      localStorage.setItem(weekKey(currentUserId, nextPlan.id), '{}')
      setShowWeekComplete(false)
      if (planId === 'week4') {
        toast.success('Full cycle complete! Starting Week 1 again. 🎉')
      } else {
        toast.success(`Week ${idx + 1} complete — moving on to Week ${idx + 2}!`)
      }
    }, 3200)
    return () => {
      clearTimeout(timer)
      advancingRef.current = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allWeekDone, mounted, currentUserId, planId])

  const handleToggleExercise = (exerciseId: string) => {
    const newState = { ...completedRef.current }
    if (newState[exerciseId]) {
      delete newState[exerciseId]
    } else {
      newState[exerciseId] = true
    }
    completedRef.current = newState
    setCompletedExercises(newState)
    saveCompletionState(newState)
  }

  const handleResetWeek = () => {
    completedRef.current = {}
    setCompletedExercises({})
    saveCompletionState({})
    toast.info('Week progress reset.')
  }

  const handleSwitchUser = (userId: string) => {
    setCurrentUserId(userId)
    setPlanId('') // reloaded from storage by the plan effect
    localStorage.setItem('workout_current_user', userId)
    setUserDropdownOpen(false)
  }

  const handleSwitchPlan = (nextPlan: PlanId) => {
    setPlanId(nextPlan)
    if (currentUserId) {
      localStorage.setItem(`workout_plan_${currentUserId}`, nextPlan)
    }
    setUserDropdownOpen(false)
  }

  const isToday = selectedDay === getTodayDay()
  const currentUser = users.find((u: UserProfile) => u?.id === currentUserId)
  const weekNumber = PLANS.findIndex((p) => p.id === planId) + 1

  if (!mounted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-3">
          <Dumbbell className="w-10 h-10 text-primary" />
          <p className="text-muted-foreground text-sm">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
              <Dumbbell className="w-5 h-5 text-primary" />
            </div>
            <h1 className="font-display font-bold text-lg tracking-tight">Workout Tracker</h1>
          </div>

          {/* User Switcher */}
          <div className="relative">
            <button
              onClick={() => setUserDropdownOpen(!userDropdownOpen)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary hover:bg-secondary/80 transition-colors text-sm font-medium"
            >
              <User className="w-4 h-4 text-primary" />
              <span>{currentUser?.name ?? 'User'}</span>
              <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${userDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
              {userDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 top-full mt-1 w-40 bg-card border border-border rounded-lg shadow-lg overflow-hidden z-50"
                >
                  {(users ?? []).map((user: UserProfile) => (
                    <button
                      key={user?.id}
                      onClick={() => handleSwitchUser(user?.id)}
                      className={`w-full text-left px-4 py-2.5 text-sm transition-colors hover:bg-secondary ${
                        user?.id === currentUserId ? 'text-primary font-semibold bg-primary/5' : 'text-foreground'
                      }`}
                    >
                      {user?.name ?? 'User'}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Close dropdown on outside click */}
      {userDropdownOpen && (
        <div className="fixed inset-0 z-30" onClick={() => setUserDropdownOpen(false)} />
      )}

      <main className="max-w-2xl mx-auto px-4 pb-24">
        {/* Plan Selector + week progress */}
        <div className="pt-4">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
            {PLANS.map((plan) => {
              const isSelected = plan.id === planId
              return (
                <button
                  key={plan.id}
                  onClick={() => handleSwitchPlan(plan.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                    isSelected
                      ? 'bg-primary/15 text-primary ring-1 ring-primary/40'
                      : 'bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground'
                  }`}
                >
                  {plan.label}
                </button>
              )
            })}
          </div>
          <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground/80">
            {PLANS.find((p) => p.id === planId)?.hint ?? ''}
          </p>

          {/* Week progress */}
          {!loading && weekTotal > 0 && (
            <div className="mt-2.5 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <ProgressBar completed={weekDone} total={weekTotal} />
              </div>
              <span className="text-[11px] font-mono text-muted-foreground whitespace-nowrap">
                {weekDone}/{weekTotal} this week
              </span>
              {weekDone > 0 && (
                <button
                  onClick={handleResetWeek}
                  className="text-[11px] text-muted-foreground hover:text-primary transition-colors whitespace-nowrap"
                >
                  Reset week
                </button>
              )}
            </div>
          )}
        </div>

        {/* Day Navigation */}
        <div className="py-4 overflow-x-auto scrollbar-none">
          <div className="flex gap-1.5 min-w-max">
            {DAYS.map((day) => {
              const isSelected = day === selectedDay
              const isDayToday = day === getTodayDay()
              const exercises = workoutPlan?.[day] ?? []
              const hasWorkout = (exercises?.length ?? 0) > 0
              const dayDone = isDayDone(day)
              return (
                <button
                  key={day}
                  onClick={() => setSelectedDay(day)}
                  className={`relative flex flex-col items-center px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isSelected
                      ? 'bg-primary text-primary-foreground shadow-md shadow-primary/25'
                      : isDayToday
                      ? 'bg-primary/10 text-primary hover:bg-primary/20'
                      : 'bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground'
                  }`}
                >
                  <span className="text-xs opacity-70">{DAY_LABELS[day]}</span>
                  {hasWorkout && (
                    <span
                      className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full ${
                        dayDone ? 'bg-emerald-400' : isSelected ? 'bg-primary-foreground' : 'bg-primary'
                      }`}
                    />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Day Title & Progress */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-bold text-xl tracking-tight">
              {DAY_FULL_LABELS[selectedDay] ?? selectedDay}
              {isToday && (
                <span className="ml-2 text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full align-middle">
                  Today
                </span>
              )}
            </h2>
            {totalCount > 0 && (
              <span className="text-sm text-muted-foreground font-mono">
                {completedCount}/{totalCount}
              </span>
            )}
          </div>
          {totalCount > 0 && (
            <ProgressBar completed={completedCount} total={totalCount} />
          )}
        </div>

        {/* Exercise List */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 rounded-xl bg-card animate-pulse" />
            ))}
          </div>
        ) : totalCount === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-16"
          >
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-secondary flex items-center justify-center">
              <span className="text-3xl">😴</span>
            </div>
            <h3 className="font-display font-semibold text-lg mb-1">Rest Day</h3>
            <p className="text-muted-foreground text-sm">No workouts scheduled. Take it easy and recover!</p>
            <p className="text-muted-foreground/70 text-xs mt-1">Friday &amp; Saturday are rest days for both Baba and Mumma.</p>
          </motion.div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence mode="wait">
              {todayExercises.map((exercise: Exercise, index: number) => (
                <motion.div
                  key={exercise?.id ?? index}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05, duration: 0.25 }}
                >
                  <ExerciseCard
                    exercise={exercise}
                    completed={!!completedExercises?.[exercise?.id]}
                    onToggle={() => handleToggleExercise(exercise?.id)}
                    onGifClick={() => setModalGif({ gifFile: exercise?.gifFile, name: exercise?.name })}
                  />
                </motion.div>
              ))}
            </AnimatePresence>

            {/* End of day */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: todayExercises.length * 0.05, duration: 0.25 }}
              className={`rounded-xl border p-4 flex items-center gap-3 transition-colors ${
                allDayDone ? 'border-emerald-400/40 bg-emerald-400/10' : 'border-border bg-card'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors ${
                  allDayDone ? 'bg-emerald-400/20 text-emerald-400' : 'bg-secondary text-muted-foreground'
                }`}
              >
                {allDayDone ? <CheckCircle2 className="w-5 h-5" /> : <Flag className="w-5 h-5" />}
              </div>
              <div className="min-w-0">
                <p className={`font-display font-semibold text-sm ${allDayDone ? 'text-emerald-400' : 'text-foreground'}`}>
                  {allDayDone ? 'End of day — all done! 🎉' : 'End of day'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {allDayDone
                    ? `Every exercise checked for ${DAY_FULL_LABELS[selectedDay] ?? selectedDay}.`
                    : `${totalCount - completedCount} exercise${totalCount - completedCount === 1 ? '' : 's'} left before this day is complete.`}
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </main>

      {/* Week Complete Overlay (auto-advances to the next week) */}
      <AnimatePresence>
        {showWeekComplete && planId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6"
          >
            <div className="absolute inset-0 bg-black/60 backdrop-blur-md" />
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className="relative bg-card rounded-2xl p-8 text-center max-w-sm w-full border border-border shadow-2xl"
            >
              <motion.div
                initial={{ rotate: -15, scale: 0 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ delay: 0.1, type: 'spring', stiffness: 400, damping: 20 }}
                className="w-20 h-20 mx-auto mb-5 rounded-2xl bg-gradient-to-br from-primary to-orange-400 flex items-center justify-center shadow-lg shadow-primary/30"
              >
                <Trophy className="w-10 h-10 text-white" />
              </motion.div>
              <motion.h2
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.15 }}
                className="font-display font-bold text-2xl tracking-tight mb-2"
              >
                Week {weekNumber} Complete! 🎉
              </motion.h2>
              <motion.p
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="text-muted-foreground text-sm"
              >
                {planId === 'week4'
                  ? 'Full cycle complete — restarting from Week 1…'
                  : `Every day checked. Moving on to Week ${weekNumber + 1}…`}
              </motion.p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* GIF Modal */}
      <AnimatePresence>
        {modalGif && (
          <GifModal
            gifFile={modalGif.gifFile}
            name={modalGif.name}
            onClose={() => setModalGif(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
