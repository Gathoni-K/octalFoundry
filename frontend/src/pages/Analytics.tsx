import React, { useState } from 'react';
import { Brain, ArrowRight } from 'lucide-react';

const Analytics: React.FC = () => {
  // Interactive tooltips state for the 90-day grid
  const [hoveredCell, setHoveredCell] = useState<{
    row: number;
    col: number;
    value: number;
    date: string;
    typeName: string;
    detail: string;
  } | null>(null);

  // Interactive state for Module Mastery
  const [activeModule, setActiveModule] = useState<number | null>(null);

  // 90-day grid data (5 rows, 20 columns)
  // 0 = Empty/Beige, 1 = Sprint Light (Brown), 2 = Sync Heavy (Orange)
  const gridData = [
    [0, 0, 1, 1, 0, 1, 0, 0, 1, 2, 2, 0, 0, 2, 2, 0, 0, 1, 0, 1],
    [0, 0, 0, 0, 2, 0, 1, 2, 2, 2, 2, 0, 1, 1, 1, 2, 1, 2, 2, 0],
    [0, 1, 2, 0, 0, 0, 2, 0, 2, 2, 2, 0, 0, 2, 0, 1, 0, 2, 2, 1],
    [2, 2, 1, 2, 1, 1, 0, 2, 1, 1, 1, 0, 1, 2, 2, 2, 2, 2, 0, 0],
    [0, 0, 2, 0, 0, 0, 0, 1, 0, 1, 1, 2, 2, 2, 1, 0, 0, 0, 0, 1]
  ];

  // Helper to determine background color of the grid cell
  const getCellColorClass = (val: number) => {
    switch (val) {
      case 2:
        return 'bg-[#FF8C00] hover:scale-110 shadow-sm shadow-[#FF8C00]/20'; // Sync Heavy
      case 1:
        return 'bg-[#B5894F] hover:scale-110 shadow-sm shadow-[#B5894F]/20'; // Sprint Light
      default:
        return 'bg-[#EAE5DB] dark:bg-[#334155]/40 hover:bg-slate-300 dark:hover:bg-slate-700'; // Light beige/Empty
    }
  };

  // Helper to generate realistic tooltips for 90 days
  const handleCellHover = (row: number, col: number, value: number) => {
    const totalDaysAgo = (19 - col) * 5 + (4 - row);
    const date = new Date();
    date.setDate(date.getDate() - totalDaysAgo);
    const dateString = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    
    let typeName = "Rest or Offline Reading";
    let detail = "Self-directed studies; no telemetry points logged.";
    if (value === 1) {
      typeName = "Sprint Light Session";
      detail = "4.2x components validated, 1.5h sustained focus.";
    } else if (value === 2) {
      typeName = "Sync Heavy Session";
      detail = "High collaborative flow, 2.8h session intensity.";
    }
    
    setHoveredCell({ row, col, value, date: dateString, typeName, detail });
  };

  const modules = [
    { name: 'Physics II', score: 88, progress: '88%', velocity: '9.2 pts/hr', complexity: 'High' },
    { name: 'Materials', score: 72, progress: '72%', velocity: '7.1 pts/hr', complexity: 'Med-High' },
    { name: 'History', score: 48, progress: '48%', velocity: '4.5 pts/hr', complexity: 'Medium' },
    { name: 'Calculus', score: 95, progress: '95%', velocity: '11.4 pts/hr', complexity: 'Very High' },
    { name: 'Design', score: 64, progress: '64%', velocity: '8.0 pts/hr', complexity: 'Medium' },
  ];

  return (
    <div className="-m-8 p-6 lg:p-10 bg-[#F4F5F6] dark:bg-[#0F172A] min-h-[calc(100vh-70px)] space-y-10 transition-colors duration-300">
      
      {/* HEADER SECTION */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Performance <span className="font-serif italic font-semibold text-[#B5894F] dark:text-[#D9A75D] ml-1">Engine</span>
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm max-w-xl font-medium leading-relaxed">
            Real-time visual telemetry of your cognitive output and session intensity. Refined. Forged. Precise.
          </p>
        </div>
        
        {/* Streak and output grade info */}
        <div className="flex items-center gap-8 self-start md:self-auto select-none">
          <div>
            <span className="text-[10px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase block">Current Streak</span>
            <p className="text-3xl font-extrabold text-[#FF8C00] mt-0.5">14 Days</p>
          </div>
          
          <div className="h-10 w-[1px] bg-slate-300 dark:bg-slate-700"></div>
          
          <div>
            <span className="text-[10px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase block">Output Grade</span>
            <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-0.5">A+</p>
          </div>
        </div>
      </header>

      {/* DASHBOARD GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT COLUMN: Study Streak & Module Mastery */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* STUDY STREAK INTENSITY CARD */}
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

            {/* CONTRIBUTION GRID */}
            <div className="my-8 relative">
              <div className="flex flex-col gap-1.5 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-200">
                {gridData.map((row, rIdx) => (
                  <div key={rIdx} className="flex gap-1.5 min-w-[500px]">
                    {row.map((val, cIdx) => (
                      <div
                        key={cIdx}
                        className={`w-6 h-6 rounded-md transition-all duration-200 cursor-pointer ${getCellColorClass(val)}`}
                        onMouseEnter={() => handleCellHover(rIdx, cIdx, val)}
                        onMouseLeave={() => setHoveredCell(null)}
                      />
                    ))}
                  </div>
                ))}
              </div>

              {/* Grid cell tooltip popup */}
              {hoveredCell && (
                <div className="absolute z-10 bottom-full mb-3 left-1/2 transform -translate-x-1/2 bg-slate-950 text-white text-xs rounded-xl p-3 shadow-xl w-60 border border-slate-800 animate-in fade-in slide-in-from-bottom-2 duration-200">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-1.5 mb-1.5">
                    <span className="font-bold text-[10px] text-slate-400 uppercase">{hoveredCell.date}</span>
                    <span className={`w-2.5 h-2.5 rounded-full ${hoveredCell.value === 2 ? 'bg-[#FF8C00]' : hoveredCell.value === 1 ? 'bg-[#B5894F]' : 'bg-slate-600'}`} />
                  </div>
                  <p className="font-bold text-slate-200">{hoveredCell.typeName}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">{hoveredCell.detail}</p>
                </div>
              )}
            </div>

            {/* GRID LEGEND & CALIBRATION */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800 pt-5">
              <div className="flex items-center gap-5">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 bg-[#FF8C00] rounded-sm shadow-sm" />
                  <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Sync Heavy</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 bg-[#B5894F] rounded-sm shadow-sm" />
                  <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Sprint Light</span>
                </div>
              </div>
              <span className="text-[10px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase">
                Data Points Calibrated 04:00 AM UTC
              </span>
            </div>
          </div>

          {/* MODULE MASTERY CARD */}
          <div className="bg-white dark:bg-[#1E293B] p-6 lg:p-8 rounded-3xl shadow-[0_10px_30px_rgba(0,0,0,0.02)] dark:shadow-[0_10px_30px_rgba(0,0,0,0.15)] transition-all duration-300">
            <div className="space-y-1">
              <span className="text-[11px] font-extrabold tracking-wider text-[#A97C42] dark:text-[#D9A75D] uppercase">
                Module Mastery
              </span>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Structural Analysis</h2>
              <p className="text-slate-500 dark:text-slate-400 text-xs font-medium max-w-xl">
                Real-time performance across current term modules based on submission velocity and complexity metrics.
              </p>
            </div>

            {/* MODULE MASTERY CHART */}
            <div className="my-10">
              <div className="grid grid-cols-5 gap-4 items-end h-48 border-b border-slate-100 dark:border-slate-800 pb-2">
                {modules.map((mod, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col items-center group relative cursor-pointer"
                    onMouseEnter={() => setActiveModule(idx)}
                    onMouseLeave={() => setActiveModule(null)}
                  >
                    {/* Tooltip on bar hover */}
                    <div className={`absolute bottom-full mb-2 bg-slate-950 text-white rounded-lg p-2 text-[10px] shadow-md z-10 w-28 text-center transition-all duration-200 ${activeModule === idx ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}`}>
                      <p className="font-bold">{mod.name}</p>
                      <p className="text-slate-400 mt-0.5">Velocity: {mod.velocity}</p>
                      <p className="text-[#D9A75D] font-semibold mt-0.5">Level: {mod.complexity}</p>
                    </div>

                    {/* Bar track and fill */}
                    <div className="w-8 sm:w-12 h-36 bg-slate-100 dark:bg-slate-800 rounded-t-lg relative overflow-hidden transition-colors group-hover:bg-slate-200 dark:group-hover:bg-slate-700/80">
                      <div
                        className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#B5894F] to-[#FF8C00] rounded-t-lg transition-all duration-1000 ease-out"
                        style={{ height: mod.progress }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Module names row */}
              <div className="grid grid-cols-5 gap-4 mt-3">
                {modules.map((mod, idx) => (
                  <div key={idx} className="text-center">
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block truncate">
                      {mod.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* AUDIT BUTTON */}
            <div className="flex">
              <button className="text-xs font-bold text-[#A97C42] hover:text-[#FF8C00] dark:text-[#D9A75D] dark:hover:text-amber-400 transition-colors flex items-center gap-1.5 cursor-pointer uppercase tracking-wider group">
                Detailed Audit
                <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Cognitive Load & Session Archetypes */}
        <div className="space-y-8">
          
          {/* COGNITIVE LOAD CARD */}
          <div className="bg-[#18181B] text-white p-6 lg:p-8 rounded-3xl shadow-xl relative overflow-hidden group hover:shadow-[#FF8C00]/5 transition-all duration-300">
            {/* Ambient gold glow in top right */}
            <div className="absolute -top-12 -right-12 w-24 h-24 bg-[#FF8C00]/10 rounded-full blur-2xl group-hover:bg-[#FF8C00]/20 transition-all duration-500" />
            
            <div className="relative z-10 space-y-4">
              {/* Gear brain icon with circle background */}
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
                    Efficiency: 88%
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#FF8C00] translate-y-1" />
                  </span>
                </h3>
              </div>
              
              <p className="text-xs text-[#A1A1AA] font-medium leading-relaxed pt-2">
                Your focus stability is 12% higher during afternoon sessions than morning sprints.
              </p>
            </div>
          </div>

          {/* SESSION ARCHETYPES CARD */}
          <div className="bg-[#EAEAEA] dark:bg-[#202738] p-6 lg:p-8 rounded-3xl shadow-[0_10px_30px_rgba(0,0,0,0.01)] transition-all duration-300">
            <span className="text-[11px] font-extrabold tracking-wider text-slate-500 dark:text-slate-400 uppercase">
              Session Archetypes
            </span>
            
            <div className="mt-6 space-y-6">
              
              {/* SPRINT ITEM */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm font-bold text-slate-800 dark:text-slate-200">
                  <span>Sprint</span>
                  <span className="opacity-60">65%</span>
                </div>
                
                {/* Thick active progress bar */}
                <div className="h-10 bg-white dark:bg-slate-800/60 rounded-xl overflow-hidden relative flex items-center">
                  <div
                    className="bg-[#E07A00] h-full transition-all duration-1000 ease-out flex items-center px-4"
                    style={{ width: '65%' }}
                  >
                    <span className="text-[9px] font-extrabold text-white tracking-widest uppercase whitespace-nowrap">
                      High Intensity Output
                    </span>
                  </div>
                </div>
              </div>

              {/* SYNC ITEM */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm font-bold text-slate-800 dark:text-slate-200">
                  <span>Sync</span>
                  <span className="opacity-60">35%</span>
                </div>
                
                {/* Thick active progress bar */}
                <div className="h-10 bg-white dark:bg-slate-800/60 rounded-xl overflow-hidden relative flex items-center">
                  <div
                    className="bg-[#3ECFBB] h-full transition-all duration-1000 ease-out flex items-center px-4"
                    style={{ width: '35%' }}
                  >
                    <span className="text-[9px] font-extrabold text-slate-900 tracking-widest uppercase whitespace-nowrap">
                      Collaborative Flow
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* FOOTER METRIC NOTE */}
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium italic mt-6 leading-relaxed border-t border-slate-300/40 dark:border-slate-800 pt-4">
              Sprint sessions yield 3.4x more validated components per hour than Sync sessions.
            </p>
          </div>
          
        </div>
      </div>
      
    </div>
  );
};

export default Analytics;
