import React, { useEffect, useState, useCallback } from 'react'
import { BookOpen, Plus, Flag, CheckCircle2, Circle, Loader2, MapPin } from 'lucide-react'
import {
  getActiveRoadmap,
  getMilestones,
  getPaceCheckpoint,
  setPaceCheckpoint,
  createRoadmap,
  type Roadmap,
  type Milestone,
  type PaceCheckpoint,
} from '../api/roadmap'

const progressToNumber = (p: Milestone['progress']): number => {
  if (p === 'completed') return 100
  if (p === 'inProgress') return 50
  return 0
}

const progressLabel: Record<Milestone['progress'], string> = {
  completed: 'Completed',
  inProgress: 'In Progress',
  notStarted: 'Not Started',
}

const progressColor: Record<Milestone['progress'], string> = {
  completed: 'text-teal-500',
  inProgress: 'text-orange-500',
  notStarted: 'text-[var(--text-app)]/30',
}

function MilestoneCard({
  milestone,
  isCheckpoint,
  settingCheckpoint,
  onSetCheckpoint,
}: {
  milestone: Milestone
  isCheckpoint: boolean
  settingCheckpoint: boolean
  onSetCheckpoint: (id: string) => void
}) {
  const pct = progressToNumber(milestone.progress)

  return (
    <div
      className={`relative flex flex-col bg-[var(--card-bg)] border rounded-2xl px-6 py-5 w-full shadow-[var(--card-shadow)] gap-3 hover:-translate-y-1 hover:shadow-primary/20 transition-all duration-300 ${
        isCheckpoint
          ? 'border-orange-400 ring-1 ring-orange-400/40'
          : 'border-[var(--nav-border)]'
      }`}
    >
      {isCheckpoint && (
        <span className="absolute -top-3 left-5 bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
          <MapPin size={9} /> Pace Checkpoint
        </span>
      )}

      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          {milestone.progress === 'completed' ? (
            <CheckCircle2 size={16} className="text-teal-500 shrink-0 mt-0.5" />
          ) : milestone.progress === 'inProgress' ? (
            <Loader2 size={16} className="text-orange-500 shrink-0 mt-0.5 animate-spin" />
          ) : (
            <Circle size={16} className="text-[var(--text-app)]/20 shrink-0 mt-0.5" />
          )}
          <span className="text-[var(--text-app)] font-bold text-sm leading-snug">
            {milestone.title}
          </span>
        </div>
        <span className={`text-xs font-semibold shrink-0 ${progressColor[milestone.progress]}`}>
          {progressLabel[milestone.progress]}
        </span>
      </div>

      <p className="text-xs text-[var(--text-app)]/50 leading-relaxed line-clamp-2">
        {milestone.description}
      </p>

      {/* Progress bar */}
      <div className="w-full bg-[var(--nav-border)] rounded-full h-1.5">
        <div
          className={`h-1.5 rounded-full transition-all duration-500 ${
            pct === 100 ? 'bg-teal-500' : pct > 0 ? 'bg-orange-500' : 'bg-gray-300'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="flex items-center justify-between">
        <span className="text-xs text-[var(--text-app)]/30">Step {milestone.order}</span>
        {!isCheckpoint && (
          <button
            onClick={() => onSetCheckpoint(milestone.id)}
            disabled={settingCheckpoint}
            className="text-xs font-semibold text-orange-500 hover:text-orange-600 disabled:opacity-40 transition-colors flex items-center gap-1"
          >
            <Flag size={10} />
            Set as checkpoint
          </button>
        )}
      </div>
    </div>
  )
}

function LearningPath() {
  const [roadmap, setRoadmap] = useState<Roadmap | null>(null)
  const [milestones, setMilestones] = useState<Milestone[]>([])
  const [checkpoint, setCheckpoint] = useState<PaceCheckpoint | null>(null)
  const [loading, setLoading] = useState(true)
  const [settingCheckpoint, setSettingCheckpoint] = useState(false)
  const [creatingRoadmap, setCreatingRoadmap] = useState(false)
  const [topic, setTopic] = useState('')

  const fetchAll = useCallback(async () => {
    setLoading(true)
    try {
      const rm = await getActiveRoadmap()
      setRoadmap(rm)
      if (!rm) return

      const [ms, cp] = await Promise.all([
        getMilestones(rm.id),
        getPaceCheckpoint(rm.id),
      ])
      setMilestones(ms)
      setCheckpoint(cp)
    } catch {
      // silently fall through — empty states handle it
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  const handleSetCheckpoint = async (milestoneId: string) => {
    if (!roadmap) return
    setSettingCheckpoint(true)
    try {
      await setPaceCheckpoint(roadmap.id, milestoneId)
      const cp = await getPaceCheckpoint(roadmap.id)
      setCheckpoint(cp)
    } catch {
      // TODO: surface error toast
    } finally {
      setSettingCheckpoint(false)
    }
  }

  const handleCreateRoadmap = async () => {
    if (!topic.trim()) return
    setCreatingRoadmap(true)
    try {
      await createRoadmap(topic.trim())
      await fetchAll()
    } catch (error) {
      console.error('Failed to create roadmap:', error)
    } finally {
      setCreatingRoadmap(false)
    }
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <header>
        <h1 className="text-3xl font-bold text-[var(--text-app)]">Learning Path</h1>
        <p className="text-[var(--text-app)]/60 mt-2">
          {roadmap ? `Topic: ${roadmap.topic ?? 'Your Roadmap'}` : 'Track your progress across all milestones.'}
        </p>
      </header>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl h-48 animate-pulse" />
          ))}
        </div>
      ) : !roadmap ? (
        <div className="flex flex-col items-center justify-center py-16 gap-4 border border-dashed border-[var(--nav-border)] rounded-xl">
          <div className="p-4 bg-[var(--card-bg)] rounded-full">
            <BookOpen className="w-8 h-8 text-[var(--text-app)]/30" />
          </div>
          <div className="text-center">
            <h3 className="text-lg font-semibold text-[var(--text-app)]">No active roadmap yet!</h3>
            <p className="text-[var(--text-app)]/40 text-sm mt-1">Generate a roadmap to start tracking your milestones.</p>
          </div>
          <div className="flex flex-col gap-2 items-center">
            <input
              type="text"
              placeholder="e.g. Machine Learning"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="px-3 py-2 bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-lg text-sm text-[var(--text-app)] focus:outline-none focus:border-orange-500 transition-colors w-64"
            />
            <button
              onClick={handleCreateRoadmap}
              disabled={creatingRoadmap || !topic.trim()}
              className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium cursor-pointer hover:bg-orange-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {creatingRoadmap ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Create Roadmap
            </button>
          </div>
        </div>
      ) : milestones.length === 0 ? (
        <div className="text-center py-12 text-sm text-[var(--text-app)]/40">
          Your roadmap is being generated — milestones will appear here shortly.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 w-full">
          {milestones.map((milestone) => (
            <MilestoneCard
              key={milestone.id}
              milestone={milestone}
              isCheckpoint={checkpoint?.checkpointMilestoneId === milestone.id}
              settingCheckpoint={settingCheckpoint}
              onSetCheckpoint={handleSetCheckpoint}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export default LearningPath