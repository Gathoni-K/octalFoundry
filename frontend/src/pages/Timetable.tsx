import React, { useState, useEffect } from "react";
import {
  Upload,
  CalendarDays,
  FileText,
  HelpCircle,
  CheckCircle,
  Calendar,
  SlidersHorizontal,
  MoreVertical,
  Clock,
  Zap,
  Loader2,
} from "lucide-react";
import { useModuleStore } from "../store/StoreGlobleState";
import { handleUpload as uploadTimetable } from "../features/timetable/uploadTimetable";
import { confirmModule } from "../features/timetable/confirmModule";
import { getTodaysTimetable, type TodayEntry } from "../api/timetable";
import { getTodaysSyncContent, type SyncContentItem } from "../api/syncContent";

const getBorderColor = (type: string) => {
  switch (type) {
    case 'lecture': return 'border-l-primary'
    case 'lab': return 'border-l-blue-400'
    case 'seminar': return 'border-l-purple-400'
    default: return 'border-l-gray-300'
  }
}

const getTagStyle = (type: string) => {
  switch (type) {
    case 'lecture': return 'bg-gray-100 text-gray-600'
    case 'lab': return 'bg-blue-100 text-blue-700'
    case 'seminar': return 'bg-purple-100 text-purple-700'
    default: return 'bg-gray-100 text-gray-600'
  }
}

function formatTime(time: string): string {
  const [hourStr, minuteStr] = time.split(':')
  const hour = parseInt(hourStr, 10)
  const suffix = hour >= 12 ? 'PM' : 'AM'
  const displayHour = hour % 12 === 0 ? 12 : hour % 12
  return `${displayHour}:${minuteStr} ${suffix}`
}

const Timetable = () => {
  const [file, setFile] = useState<File | null>(null);
  const [uploaded, setUploaded] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [todayEntries, setTodayEntries] = useState<TodayEntry[]>([]);
  const [todayLoading, setTodayLoading] = useState(true);
  const [todayDay, setTodayDay] = useState('');
  const [nextSync, setNextSync] = useState<SyncContentItem | null>(null);

  const modules = useModuleStore((state) => state.modules);

  useEffect(() => {
    getTodaysTimetable()
      .then((res) => {
        setTodayDay(res.day);
        setTodayEntries(res.entries);
      })
      .catch(() => setTodayEntries([]))
      .finally(() => setTodayLoading(false));

    getTodaysSyncContent()
      .then((items) => {
        if (items.length > 0) {
          setNextSync(items[0]);
        }
      })
      .catch(() => setNextSync(null));
  }, []);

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

              <label htmlFor="timetable-file-input" className="cursor-pointer">
                <span className="bg-primary text-white px-8 py-3 rounded-xl font-bold hover:brightness-110 transition-all inline-block shadow-lg shadow-primary/20 active:scale-95">
                  {file ? "Change File" : "Select File"}
                </span>
                <input
                  id="timetable-file-input"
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

          <div className="bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl p-6 shadow-[var(--card-shadow)]">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold flex items-center gap-2 text-[var(--text-app)]">
                <Calendar size={20} className="text-primary" />
                Today's Schedule
                {todayDay && (
                  <span className="text-xs font-normal text-[var(--text-app)]/40 capitalize ml-1">— {todayDay}</span>
                )}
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

            {todayLoading ? (
              <div className="flex items-center justify-center py-10 gap-2 text-[var(--text-app)]/40">
                <Loader2 size={16} className="animate-spin" />
                <span className="text-sm">Loading today's classes...</span>
              </div>
            ) : todayEntries.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 gap-2 text-center">
                <Calendar size={32} className="text-[var(--text-app)]/20" />
                <p className="text-sm font-medium text-[var(--text-app)]/40">No confirmed classes today</p>
                <p className="text-xs text-[var(--text-app)]/30">Upload a timetable and confirm your entries to see them here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {todayEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className={`flex gap-4 p-4 rounded-xl border-l-4 transition-all hover:-translate-y-0.5 ${getBorderColor(entry.moduleType)} bg-[var(--bg-app)]/50`}
                  >
                    <div className="shrink-0 text-right w-20">
                      <p className="text-sm font-bold text-[var(--text-app)]">{formatTime(entry.startTime)}</p>
                      <p className="text-[10px] text-[var(--text-app)]/40 uppercase tracking-wide">{formatTime(entry.endTime)}</p>
                    </div>

                    <div className="w-px bg-[var(--nav-border)] shrink-0"></div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-sm text-[var(--text-app)]">{entry.unitName}</p>
                          <p className="text-xs text-[var(--text-app)]/50 mt-0.5">
                            {[entry.location, entry.instructor].filter(Boolean).join(' · ')}
                          </p>
                        </div>
                        <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded shrink-0 ${getTagStyle(entry.moduleType)}`}>
                          {entry.moduleType}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">

          {nextSync && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-amber-500 mb-1">Study Next</p>
                <p className="text-lg font-bold text-amber-900">{nextSync.milestone.title}</p>
                <div className="flex items-center gap-1.5 mt-1">
                  <Clock size={13} className="text-amber-500" />
                  <p className="text-sm text-amber-600 font-medium">Sync Sprint</p>
                </div>
              </div>
              <div className="w-10 h-10 bg-amber-200 rounded-xl flex items-center justify-center">
                <Zap size={18} className="text-amber-600" />
              </div>
            </div>
          )}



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