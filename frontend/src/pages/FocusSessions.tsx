import React, { useState, useEffect } from 'react';
import {  Coffee, Zap } from 'lucide-react';

type Mode = 'work' | 'break'
type Status = 'idle' | 'running' | 'paused' | 'done'

const WORK_TIME = 25 * 60
const BREAK_TIME = 5 * 60

const FocusSessions: React.FC = () => {
  const [mode, setMode] = useState<Mode>('work')
  const [status, setStatus] = useState<Status>('idle')
  const [timeLeft, setTimeLeft] = useState(WORK_TIME)

  useEffect(() => {
    if (status !== 'running') return
    if (timeLeft === 0) {
      setStatus('done')
      return
    }
    const timer = setInterval(() => {
      setTimeLeft((t) => t - 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [status, timeLeft])

  const handleModeSwitch = (newMode: Mode) => {
    setMode(newMode)
    setStatus('idle')
    setTimeLeft(newMode === 'work' ? WORK_TIME : BREAK_TIME)
  }

  const handleStart = () => setStatus('running')
  const handlePause = () => setStatus('paused')
  const handleReset = () => {
    setStatus('idle')
    setTimeLeft(mode === 'work' ? WORK_TIME : BREAK_TIME)
  }

  const minutes = String(Math.floor(timeLeft / 60)).padStart(2, '0')
  const seconds = String(timeLeft % 60).padStart(2, '0')

  const feedback = {
    idle: 'Ready when you are!',
    running: mode === 'work' ? 'Stay focused, you got this! 💪' : 'Rest up, you earned it! ☕',
    paused: 'Paused — pick up where you left off.',
    done: mode === 'work' ? '🎉 Session complete! Take a break.' : '⚡ Break over! Ready to focus?'
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-12 animate-in zoom-in-95 duration-500">
      <div className="text-center">
        <h1 className="text-4xl font-black text-[var(--text-app)] mb-4 tracking-tight">Focus Session</h1>
        <p className="text-[var(--text-app)]/50">{feedback[status]}</p>
      </div>

      <div className="relative w-64 h-64 flex items-center justify-center">
        <div className="absolute inset-0 border-4 border-primary/20 rounded-full"></div>
        <div className={`absolute inset-0 border-4 border-primary rounded-full border-t-transparent ${status === 'running' ? 'animate-spin duration-[3000ms]' : ''}`}></div>
        <span className="text-5xl font-mono font-bold text-[var(--text-app)]">{minutes}:{seconds}</span>
      </div>

      <div className="flex gap-6">
        <button onClick={() => handleModeSwitch('work')} className="flex flex-col items-center gap-2 group">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-colors ${mode === 'work' ? 'bg-primary text-white' : 'bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white'}`}>
            <Zap size={24} />
          </div>
          <span className="text-xs font-bold uppercase tracking-widest text-[var(--text-app)]/40">Work</span>
        </button>
        <button onClick={() => handleModeSwitch('break')} className="flex flex-col items-center gap-2 group">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-colors ${mode === 'break' ? 'bg-tertiary text-white' : 'bg-tertiary/10 text-tertiary group-hover:bg-tertiary group-hover:text-white'}`}>
            <Coffee size={24} />
          </div>
          <span className="text-xs font-bold uppercase tracking-widest text-[var(--text-app)]/40">Break</span>
        </button>
      </div>

      <div className="flex gap-4">
        {status === 'idle' || status === 'done' ? (
          <button onClick={handleStart} className="bg-primary text-white px-10 py-4 rounded-2xl font-bold text-lg shadow-xl shadow-primary/20 hover:scale-105 active:scale-95 transition-all">
            Start Session
          </button>
        ) : status === 'running' ? (
          <button onClick={handlePause} className="bg-yellow-500 text-white px-10 py-4 rounded-2xl font-bold text-lg shadow-xl hover:scale-105 active:scale-95 transition-all">
            Pause
          </button>
        ) : (
          <button onClick={handleStart} className="bg-primary text-white px-10 py-4 rounded-2xl font-bold text-lg shadow-xl shadow-primary/20 hover:scale-105 active:scale-95 transition-all">
            Resume
          </button>
        )}
        {status !== 'idle' && (
          <button onClick={handleReset} className="bg-gray-200 text-gray-700 px-6 py-4 rounded-2xl font-bold text-lg hover:scale-105 active:scale-95 transition-all">
            Reset
          </button>
        )}
      </div>
    </div>
  );
};

export default FocusSessions;