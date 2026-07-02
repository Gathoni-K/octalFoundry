import React, { useState } from "react";
import {
  Upload,
  CalendarDays,
  CalendarCheck,
  FileText,
  HelpCircle,
  CheckCircle,
} from "lucide-react";

const Timetable = () => {
  const [file, setFile] = useState<File | null>(null);
  const [synced, setSynced] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [uploaded, setUploaded] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0] || null;
    setFile(selectedFile);
    setUploaded(false);
  };

  const handleUpload = () => {
    if (!file) return alert("No file selected!");
    setUploading(true)
    setTimeout(() => {
      setUploading(false)
      setUploaded(true)
    }, 2000)
  };

  const handleSync = (provider: string) => {
    setSynced(provider);
    setConfirmed(false);
  };

  const handleConfirm = () => {
    setConfirmed(true);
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

          {/* SUCCESS STATE */}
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
              <p className="text-sm text-[var(--text-app)]/40 mb-6">Supports PDF, PNG, JPEG (max 10MB)</p>

              <label className="cursor-pointer">
                <span className="bg-primary text-white px-8 py-3 rounded-xl font-bold hover:brightness-110 transition-all inline-block shadow-lg shadow-primary/20 active:scale-95">
                  {file ? "Change File" : "Select File"}
                </span>
                <input
                  type="file"
                  accept=".pdf,.png,.jpeg,.jpg"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {file && (
                <div className="mt-6 p-4 bg-primary/5 rounded-lg flex items-center justify-center gap-3 animate-in slide-in-from-top-2">
                  <FileText size={16} className="text-primary" />
                  <span className="text-sm font-medium">{file.name}</span>
                  <button
                    onClick={handleUpload}
                    disabled={uploading}
                    className="text-xs font-bold text-primary underline ml-4 uppercase disabled:opacity-50"
                  >
                    {uploading ? "Uploading..." : "Upload Now"}
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-4">
            <button
              className={`flex-1 flex items-center justify-center gap-3 px-6 py-4 rounded-2xl font-bold transition-all border ${synced === 'Google' ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20' : 'bg-[var(--card-bg)] border-[var(--nav-border)] hover:border-primary/50 text-[var(--text-app)]'}`}
              onClick={() => handleSync("Google")}
            >
              <CalendarCheck size={20} />
              Google Calendar
            </button>
            <button
              className={`flex-1 flex items-center justify-center gap-3 px-6 py-4 rounded-2xl font-bold transition-all border ${synced === 'Outlook' ? 'bg-primary text-white border-primary shadow-lg shadow-primary/20' : 'bg-[var(--card-bg)] border-[var(--nav-border)] hover:border-primary/50 text-[var(--text-app)]'}`}
              onClick={() => handleSync("Outlook")}
            >
              <CalendarCheck size={20} />
              Outlook
            </button>
          </div>
          {synced && <p className="text-center text-sm font-bold text-tertiary">✓ Synced with {synced}</p>}
        </div>

        <div className="space-y-6">
          <div className="bg-[var(--card-bg)] p-8 rounded-2xl border border-[var(--nav-border)] shadow-[var(--card-shadow)]">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-3">
              <FileText size={24} className="text-tertiary" />
              Preview Analysis
            </h2>
            <ul className="space-y-4 mb-8">
              {[
                { name: "Advanced Metallics 101", time: "09:00 AM", location: "Hall C, Prof. Sterling", type: "Lecture" },
                { name: "Workshop Lab: Casting", time: "11:30 AM", location: "Basement Forge", type: "Lab" },
                { name: "Structural Integrity Seminar", time: "02:00 PM", location: "Virtual Session", type: "Seminar" }
              ].map((item, i) => (
                <li key={i} className="flex gap-4 p-4 bg-[var(--bg-app)]/50 rounded-xl border-l-4 border-primary">
                  <div className="flex-1">
                    <p className="font-bold">{item.name}</p>
                    <p className="text-sm opacity-50">{item.time} — {item.location}</p>
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest px-2 py-1 bg-primary/10 text-primary rounded self-start">
                    {item.type}
                  </span>
                </li>
              ))}
            </ul>
            <button
              className={`w-full py-4 rounded-xl font-bold transition-all ${confirmed ? 'bg-tertiary text-white cursor-default' : 'bg-primary text-white hover:brightness-110 active:scale-[0.98]'}`}
              onClick={handleConfirm}
            >
              {confirmed ? "Timetable Confirmed!" : "Confirm Analysis"}
            </button>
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
            Our OCR engine can handle complex academic PDFs. Support can calibrate schedules within 24 hours if something looks off.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Timetable;