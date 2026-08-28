import React, { useEffect, useState } from 'react';
import { Brain, ArrowRight } from 'lucide-react';
import { getAnalyticsSummary } from '../api/analytics';
import type { AnalyticsSummary, GridCell } from '../api/analytics';

const getCellClass = (val: GridCell) =>
    val === 1
        ? 'bg-[#B5894F] hover:scale-110 shadow-sm shadow-[#B5894F]/20'
        : 'bg-[#EAE5DB] dark:bg-[#334155]/40 hover:bg-slate-300 dark:hover:bg-slate-700';

const Analytics: React.FC = () => {
    const [data, setData] = useState<AnalyticsSummary | null>(null);
    const [loading, setLoading] = useState(true);
    const [activeModule, setActiveModule] = useState<number | null>(null);

    useEffect(() => {
        getAnalyticsSummary()
            .then(setData)
            .catch(() => setData(null))
            .finally(() => setLoading(false));
    }, []);

    const streak = data ? `${data.streakDays} ${data.streakDays === 1 ? 'Day' : 'Days'}` : '-';

    return (
        <div className="-m-8 p-6 lg:p-10 bg-[#F4F5F6] dark:bg-[#0F172A] min-h-[calc(100vh-70px)] space-y-10 transition-colors duration-300">

            <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2">
                    <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                        Performance <span className="font-serif italic font-semibold text-[#B5894F] dark:text-[#D9A75D] ml-1">Engine</span>
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 text-sm max-w-xl font-medium leading-relaxed">
                        Real-time visual telemetry of your cognitive output and session intensity. Refined. Forged. Precise.
                    </p>
                </div>

                <div className="flex items-center gap-8 self-start md:self-auto select-none">
                    <div>
                        <span className="text-[10px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase block">Current Streak</span>
                        <p className="text-3xl font-extrabold text-[#FF8C00] mt-0.5">
                            {loading ? <span className="animate-pulse text-slate-300">—</span> : streak}
                        </p>
                    </div>

                    <div className="h-10 w-[1px] bg-slate-300 dark:bg-slate-700"></div>

                    <div>
                        <span className="text-[10px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase block">Output Grade</span>
                        <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-0.5">-</p>
                    </div>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                <div className="lg:col-span-2 space-y-8">

                    <div className="bg-white dark:bg-[#1E293B] p-6 lg:p-8 rounded-3xl shadow-[0_10px_30px_rgba(0,0,0,0.02)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.15)] relative overflow-hidden transition-all duration-300">
                        <div className="flex items-start justify-between">
                            <div className="space-y-1">
                                <span className="text-[11px] font-extrabold tracking-wider text-[#A97C42] dark:text-[#D9A75D] uppercase">
                                    Study Streak Intensity
                                </span>
                                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Forging Habit</h2>
                            </div>
                            <span className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-3 py-1 rounded-md text-[10px] font-bold tracking-wider uppercase">
                                Last 90 Days
                            </span>
                        </div>

                        <div className="my-8 relative">
                            {loading || !data ? (
                                <div className="flex flex-col items-center justify-center py-10 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
                                    <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                                        {loading ? 'Loading…' : 'Not enough data yet'}
                                    </span>
                                    {!loading && <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Check back after a few sessions.</p>}
                                </div>
                            ) : (
                                <div className="flex flex-col gap-1.5 overflow-x-auto pb-2">
                                    {data.grid.map((row, rIdx) => (
                                        <div key={rIdx} className="flex gap-1.5 min-w-[500px]">
                                            {row.map((val, cIdx) => (
                                                <div
                                                    key={cIdx}
                                                    className={`w-6 h-6 rounded-md transition-all duration-200 cursor-pointer ${getCellClass(val)}`}
                                                />
                                            ))}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800 pt-5">
                            <div className="flex items-center gap-5">
                                <div className="flex items-center gap-2">
                                    <span className="w-3 h-3 bg-[#B5894F] rounded-sm shadow-sm" />
                                    <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Active Day</span>
                                </div>
                            </div>
                            <span className="text-[10px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase">
                                Based on submission activity
                            </span>
                        </div>
                    </div>

                    <div className="bg-white dark:bg-[#1E293B] p-6 lg:p-8 rounded-3xl shadow-[0_10px_30px_rgba(0,0,0,0.02)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.15)] transition-all duration-300">
                        <div className="space-y-1">
                            <span className="text-[11px] font-extrabold tracking-wider text-[#A97C42] dark:text-[#D9A75D] uppercase">
                                Module Mastery
                            </span>
                            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Structural Analysis</h2>
                            <p className="text-slate-500 dark:text-slate-400 text-xs font-medium max-w-xl">
                                Milestone completion across your active roadmap.
                            </p>
                        </div>

                        <div className="my-10 relative">
                            {loading || !data ? (
                                <div className="flex flex-col items-center justify-center h-48 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
                                    <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                                        {loading ? 'Loading…' : 'No active roadmap'}
                                    </span>
                                    {!loading && <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Create a roadmap to see mastery metrics.</p>}
                                </div>
                            ) : data.mastery.totalMilestones === 0 ? (
                                <div className="flex flex-col items-center justify-center h-48 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
                                    <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">No milestones yet</span>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {[
                                        { label: 'Completed', count: data.mastery.completed, color: 'bg-teal-500', pct: Math.round((data.mastery.completed / data.mastery.totalMilestones) * 100) },
                                        { label: 'In Progress', count: data.mastery.inProgress, color: 'bg-[#FF8C00]', pct: Math.round((data.mastery.inProgress / data.mastery.totalMilestones) * 100) },
                                        { label: 'Not Started', count: data.mastery.notStarted, color: 'bg-slate-300 dark:bg-slate-600', pct: Math.round((data.mastery.notStarted / data.mastery.totalMilestones) * 100) },
                                    ].map((row, idx) => (
                                        <div
                                            key={idx}
                                            className="relative cursor-pointer group"
                                            onMouseEnter={() => setActiveModule(idx)}
                                            onMouseLeave={() => setActiveModule(null)}
                                        >
                                            <div className={`absolute bottom-full mb-2 bg-slate-950 text-white rounded-lg p-2 text-[10px] shadow-md z-10 w-28 text-center transition-all duration-200 ${activeModule === idx ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}`}>
                                                <p className="font-bold">{row.count} milestones</p>
                                            </div>
                                            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                                <span>{row.label}</span>
                                                <span>{row.pct}%</span>
                                            </div>
                                            <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                                                <div
                                                    className={`h-full ${row.color} rounded-full transition-all duration-1000`}
                                                    style={{ width: `${row.pct}%` }}
                                                />
                                            </div>
                                        </div>
                                    ))}
                                    <p className="text-xs text-slate-500 dark:text-slate-400 pt-2">
                                        {data.mastery.completionPercent}% overall completion · {data.mastery.totalMilestones} total milestones
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="flex">
                            <button className="text-xs font-bold text-[#A97C42] hover:text-[#FF8C00] dark:text-[#D9A75D] dark:hover:text-amber-400 transition-colors flex items-center gap-1.5 cursor-pointer uppercase tracking-wider group">
                                Detailed Audit
                                <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                            </button>
                        </div>
                    </div>
                </div>

                <div className="space-y-8">

                    <div className="bg-[#18181B] text-white p-6 lg:p-8 rounded-3xl shadow-xl relative overflow-hidden group hover:shadow-[#FF8C00]/5 transition-all duration-300">
                        <div className="absolute -top-12 -right-12 w-24 h-24 bg-[#FF8C00]/10 rounded-full blur-2xl group-hover:bg-[#FF8C00]/20 transition-all duration-500" />

                        <div className="relative z-10 space-y-4">
                            <div className="w-10 h-10 rounded-full bg-[#FF8C00]/10 flex items-center justify-center border border-[#FF8C00]/20">
                                <Brain size={20} className="text-[#FF8C00]" />
                            </div>

                            <div>
                                <span className="text-[10px] font-bold tracking-wider text-[#A1A1AA] uppercase block">
                                    Cognitive Load
                                </span>
                                <h3 className="text-2xl font-extrabold text-white mt-1 leading-snug">
                                    Peak Load <br />
                                    <span className="relative inline-block mt-1">
                                        Efficiency: -
                                        <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#FF8C00] translate-y-1" />
                                    </span>
                                </h3>
                            </div>

                            <p className="text-xs text-[#A1A1AA] font-medium leading-relaxed pt-2">
                                Need more telemetry to calculate focus stability.
                            </p>
                        </div>
                    </div>

                    <div className="bg-[#EAEAEA] dark:bg-[#202738] p-6 lg:p-8 rounded-3xl shadow-[0_10px_30px_rgba(0,0,0,0.01)] transition-all duration-300">
                        <span className="text-[11px] font-extrabold tracking-wider text-slate-500 dark:text-slate-400 uppercase">
                            Session Archetypes
                        </span>

                        <div className="mt-6">
                            <div className="flex flex-col items-center justify-center py-10 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
                                <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">Coming soon</span>
                            </div>
                        </div>
                    </div>

                </div>
            </div>

        </div>
    );
};

export default Analytics;
