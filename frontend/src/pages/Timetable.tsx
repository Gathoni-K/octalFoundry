import React, { useState } from "react";
import {
  Upload,
  CalendarDays,
  FileText,
  HelpCircle,
  CheckCircle,
  Calendar,
  SlidersHorizontal,
  MoreVertical,
  Sparkles,
  Clock,
  Zap,
} from "lucide-react";
import { useModuleStore } from "../store/StoreGlobleState";
import { handleUpload as uploadTimetable } from "../features/timetable/uploadTimetable";
import { confirmModule } from "../features/timetable/confirmModule";

const optimizedPath = [
  {
    id: 1,
    time: "09:00 AM",
    duration: "60 MINS",
    name: "Advanced Metallics 101",
    detail: "Hall C · Prof. Sterling",
    tag: "LECTURE",
    type: "lecture",
    aiSuggested: false,
  },
  {
    id: 2,
    time: "10:15 AM",
    duration: "AI SUGGESTION",
    name: "Deep Work: Metallics Review",
    detail: "Focus Mode · Pre-quiz calibration",
    tag: "AI STUDY",
    type: "ai",
    aiSuggested: true,
  },
  {
    id: 3,
    time: "11:30 AM",
    duration: "30 MINS",
    name: "Workshop Lab: Casting",
    detail: "Basement Forge · Instructor Thorne",
    tag: "LAB",
    type: "lab",
    aiSuggested: false,
  },
  {
    id: 4,
    time: "01:00 PM",
    duration: "GAP FILLED",
    name: "Rest & Recharge",
    detail: "Recommended break for peak focus later",
    tag: "BREAK",
    type: "break",
    aiSuggested: false,
  },
  {
    id: 5,
    time: "02:00 PM",
    duration: "60 MINS",
    name: "Structural Integrity Sem.",
    detail: "Virtual Session · Zoom",
    tag: "SEMINAR",
    type: "seminar",
    aiSuggested: false,
  },
]

const getBorderColor = (type: string) => {
  switch (type) {
    case 'lecture': return 'border-l-primary'
    case 'ai': return 'border-l-teal-500'
    case 'lab': return 'border-l-blue-400'
    case 'break': return 'border-l-gray-300'
    case 'seminar': return 'border-l-purple-400'
    default: return 'border-l-gray-300'
  }
}

const getTagStyle = (type: string) => {
  switch (type) {
    case 'lecture': return 'bg-gray-100 text-gray-600'
    case 'ai': return 'bg-teal-100 text-teal-700'
    case 'lab': return 'bg-blue-100 text-blue-700'
    case 'break': return 'bg-gray-100 text-gray-500'
    case 'seminar': return 'bg-purple-100 text-purple-700'
    default: return 'bg-gray-100 text-gray-600'
  }
}

const Timetable = () => {
  const [file, setFile] = useState<File | null>(null);
  const [uploaded, setUploaded] = useState(false);
  const [uploading, setUploading] = useState(false);

  const modules = useModuleStore((state) => state.modules);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0] || null;
    setFile(selectedFile);
    setUploaded(false);
  };

  const handleUploadClick = async () => {
    if (!file) {
      alert("No file selected!");
      return;
    }
    setUploading(true);
    try {
      const success = await uploadTimetable(file);
      setUploaded(success);
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmEntry = async (entryId: string) => {
    await confirmModule(entryId);
  };

  return (
    <div className="p-8 space-y-10 animate-in fade-in duration-700">
      <header>
        <h1 className="text-3xl font-bold flex items-center gap-3 text-[var(--text-app)]">
          <CalendarDays size={32} className="text-primary" />
          Timetable
        </h1>
        <p className="text-[var(--text-app)]/60 mt-2">Upload and manage your academic schedule.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* LEFT — Upload + Today's Optimized Path */}
        <div className="space-y-6">

          {uploaded ? (
            <div className="bg-green-50 border-2 border-green-400 p-10 rounded-2xl text-center space-y-4 animate-in fade-in duration-500">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle size={36} className="text-green-500" />
              </div>
              <h2 className="text-xl font-bold text-green-700">Timetable Uploaded!</h2>
              <p className="text-green-600 text-sm">{file?.name} was uploaded successfully.</p>
              <button
                onClick={() => { setFile(null); setUploaded(false); }}
                className="mt-2 text-sm font-bold text-green-600 underline cursor-pointer"
              >
                Upload a different file
              </button>
            </div>
          ) : (
            <div className="bg-[var(--card-bg)] border-2 border-dashed border-[var(--nav-border)] p-10 rounded-2xl text-center shadow-[var(--card-shadow)] group hover:border-primary/50 transition-colors">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                <Upload size={28} className="text-primary" />
              </div>
              <p className="text-lg font-semibold mb-2">Drop your timetable here</p>
              <p className="text-sm text-[var(--text-app)]/40 mb-6">Supports PNG, JPEG (max 10MB)</p>

              <label className="cursor-pointer">
                <span className="bg-primary text-white px-8 py-3 rounded-xl font-bold hover:brightness-110 transition-all inline-block shadow-lg shadow-primary/20 active:scale-95">
                  {file ? "Change File" : "Select File"}
                </span>
                <input
                  type="file"
                  accept=".png,.jpeg,.jpg"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {file && (
                <div className="mt-6 p-4 bg-primary/5 rounded-lg flex items-center justify-center gap-3 animate-in slide-in-from-top-2">
                  <FileText size={16} className="text-primary" />
                  <span className="text-sm font-medium">{file.name}</span>
                  <button
                    onClick={handleUploadClick}
                    disabled={uploading}
                    className="text-xs font-bold text-primary underline ml-4 uppercase disabled:opacity-50"
                  >
                    {uploading ? "Uploading..." : "Upload Now"}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Today's Optimized Path */}
          <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-6 shadow-[var(--card-shadow)]">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold flex items-center gap-2 text-[var(--text-app)]">
                <Calendar size={20} className="text-primary" />
                Today's Optimized Path
              </h2>
              <div className="flex items-center gap-2 text-[var(--text-app)]/40">
                <button className="hover:text-[var(--text-app)] transition-colors">
                  <SlidersHorizontal size={16} />
                </button>
                <button className="hover:text-[var(--text-app)] transition-colors">
                  <MoreVertical size={16} />
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {optimizedPath.map((session) => (
                <div
                  key={session.id}
                  className={`flex gap-4 p-4 rounded-xl border-l-4 transition-all hover:-translate-y-0.5 ${getBorderColor(session.type)} ${
                    session.aiSuggested
                      ? 'border border-dashed border-[var(--nav-border)] bg-teal-50/50'
                      : 'bg-[var(--bg-app)]/50'
                  }`}
                >
                  <div className="shrink-0 text-right w-20">
                    <p className="text-sm font-bold text-[var(--text-app)]">{session.time}</p>
                    <p className="text-[10px] text-[var(--text-app)]/40 uppercase tracking-wide">{session.duration}</p>
                  </div>

                  <div className="w-px bg-[var(--nav-border)] shrink-0"></div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          {session.aiSuggested && (
                            <Sparkles size={13} className="text-teal-500 shrink-0" />
                          )}
                          <p className="font-bold text-sm text-[var(--text-app)]">{session.name}</p>
                        </div>
                        <p className="text-xs text-[var(--text-app)]/50 mt-0.5">{session.detail}</p>
                      </div>
                      <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded shrink-0 ${getTagStyle(session.type)}`}>
                        {session.tag}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT — Study Next + Schedule Efficiency + Preview Analysis + Integrations */}
        <div className="space-y-6">

          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-amber-500 mb-1">Study Next</p>
              <p className="text-lg font-bold text-amber-900">Thermodynamics Sync</p>
              <div className="flex items-center gap-1.5 mt-1">
                <Clock size={13} className="text-amber-500" />
                <p className="text-sm text-amber-600 font-medium">in 15 mins</p>
              </div>
            </div>
            <div className="w-10 h-10 bg-amber-200 rounded-xl flex items-center justify-center">
              <Sparkles size={18} className="text-amber-600" />
            </div>
          </div>

          <div className="bg-gray-900 text-white rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-base">Schedule Efficiency</h3>

            <div className="flex items-center gap-6">
              <div className="relative w-24 h-24 shrink-0">
                <svg viewBox="0 0 36 36" className="w-24 h-24 -rotate-90">
                  <circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="3" />
                  <circle
                    cx="18" cy="18" r="15.9" fill="none"
                    stroke="#E67E22" strokeWidth="3"
                    strokeDasharray="85 15"
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-2xl font-black text-white">85%</span>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-sm font-bold text-white">+12% from last week</p>
                <p className="text-xs text-white/50 leading-relaxed">AI optimizations recovered 4.5 hours of fragmented time.</p>
              </div>
            </div>

            <button className="w-full py-3 bg-primary hover:bg-orange-600 text-white rounded-xl font-bold transition-colors flex items-center justify-center gap-2">
              <Zap size={16} />
              Apply All Sessions
            </button>
          </div>

          <div className="bg-[var(--card-bg)] p-8 rounded-2xl border border-[var(--nav-border)] shadow-[var(--card-shadow)]">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-3">
              <FileText size={24} className="text-tertiary" />
              Preview Analysis
            </h2>

            {modules.length === 0 ? (
              <p className="text-sm text-[var(--text-app)]/40 mb-8">
                Upload a timetable to see extracted classes here.
              </p>
            ) : (
              <ul className="space-y-4 mb-8">
                {modules.map((item) => (
                  <li
                    key={item.id}
                    className={`flex gap-4 p-4 bg-[var(--bg-app)]/50 rounded-xl border-l-4 ${
                      item.confirmed
                        ? "border-primary"
                        : item.certainty === "low"
                        ? "border-red-400"
                        : "border-yellow-400"
                    }`}
                  >
                    <div className="flex-1">
                      <p className="font-bold">{item.unitName}</p>
                      <p className="text-sm opacity-50">
                        {item.dayOfWeek} · {item.startTime} – {item.endTime}
                        {item.location ? ` — ${item.location}` : ""}
                        {item.instructor ? ` — ${item.instructor}` : ""}
                      </p>
                      {!item.confirmed && (
                        <p
                          className={`text-xs font-bold mt-1 uppercase tracking-wide ${
                            item.certainty === "low" ? "text-red-600" : "text-yellow-600"
                          }`}
                        >
                          {item.certainty === "low"
                            ? "We're not confident about this — please check it carefully"
                            : "Please confirm this entry"}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span className="text-[10px] font-black uppercase tracking-widest px-2 py-1 bg-primary/10 text-primary rounded self-start">
                        {item.moduleType}
                      </span>
                      {!item.confirmed && (
                        <button
                          onClick={() => handleConfirmEntry(item.id)}
                          className="text-xs font-bold text-white bg-primary px-3 py-1.5 rounded-lg hover:brightness-110 active:scale-95 transition-all"
                        >
                          Confirm
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-6 shadow-[var(--card-shadow)]">
            <h3 className="font-bold text-[var(--text-app)] mb-4">Integrations</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center">
                    <Calendar size={16} className="text-gray-600" />
                  </div>
                  <span className="text-sm font-medium text-[var(--text-app)]">Google Calendar</span>
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest px-2 py-1 bg-teal-100 text-teal-700 rounded">
                  ACTIVE
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center">
                    <Calendar size={16} className="text-gray-600" />
                  </div>
                  <span className="text-sm font-medium text-[var(--text-app)]">Outlook</span>
                </div>
                <button className="text-[10px] font-black uppercase tracking-widest px-2 py-1 border border-[var(--nav-border)] text-[var(--text-app)]/50 rounded hover:border-primary hover:text-primary transition-colors">
                  CONNECT
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-tertiary/10 p-6 rounded-2xl border border-tertiary/20 flex items-start gap-4">
        <div className="w-10 h-10 bg-tertiary/20 rounded-xl flex items-center justify-center shrink-0">
          <HelpCircle size={20} className="text-tertiary" />
        </div>
        <div>
          <h3 className="font-bold text-tertiary">Need a Hand?</h3>
          <p className="text-sm opacity-70 mt-1">
            Our OCR engine reads your timetable automatically. If any class looks off, confirm and correct it above.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Timetable;