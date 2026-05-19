import React, { useState } from "react";
import {
  Upload,
  CalendarDays,
  CalendarCheck,
  FileText,
  HelpCircle,
} from "lucide-react";

const Timetable = () => {
  const [file, setFile] = useState<File | null>(null);
  const [synced, setSynced] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0] || null;
    setFile(selectedFile);
  };

  const handleUpload = () => {
    if (file) {
      console.log("Uploading:", file.name);
    } else {
      alert("No file selected!");
    }
  };

  const handleSync = (provider: string) => {
    setSynced(provider);
    setConfirmed(false);
  };

  const handleConfirm = () => {
    setConfirmed(true);
  };

  return (
    <div className="flex flex-col max-w-6xl mx-auto w-full">
      {/* Header */}
      <div className="mb-8">
        <h1 className="flex items-center text-3xl font-bold text-secondary mb-2">
          <CalendarDays className="w-7 h-7 mr-3 text-primary" />
          Timetable
        </h1>
        <p className="text-gray-500">Upload and manage your timetable</p>
      </div>

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Left Column: Upload & Sync */}
        <div className="flex flex-col gap-6">
          {/* Upload Section */}
          <div className="flex flex-col items-center justify-center p-10 border-2 border-dashed border-gray-300 rounded-2xl bg-[var(--card-bg)] shadow-[var(--card-shadow)] hover:border-primary transition-colors text-center">
            <Upload className="w-10 h-10 text-gray-400 mb-4" />
            <p className="text-lg font-medium text-secondary mb-4">
              Drop your timetable here
            </p>

            <input
              type="file"
              accept=".pdf,.png,.jpeg,.jpg"
              onChange={handleFileChange}
              className="mb-4 block w-full max-w-xs text-sm text-gray-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary/10 file:text-primary hover:file:bg-primary hover:file:text-white cursor-pointer transition-all"
            />

            <button
              onClick={handleUpload}
              className="bg-primary text-white font-semibold py-2.5 px-8 rounded-lg shadow-sm hover:opacity-90 transition-opacity w-full max-w-xs"
            >
              Upload
            </button>

            {file && (
              <p className="mt-4 text-sm font-medium text-tertiary">
                Selected: {file.name}
              </p>
            )}
            <p className="mt-2 text-xs text-gray-400">
              Supports PDF, PNG, JPEG (max 10MB)
            </p>
          </div>

          {/* Sync Buttons */}
          <div className="flex flex-col sm:flex-row gap-4">
            <button
              onClick={() => handleSync("Google")}
              className="flex-1 flex items-center justify-center gap-2 border border-gray-200 bg-white text-secondary px-4 py-3 rounded-xl shadow-sm hover:bg-gray-50 transition-colors font-medium"
            >
              <CalendarCheck className="w-5 h-5 text-gray-500" />
              Sync with Google
            </button>
            <button
              onClick={() => handleSync("Outlook")}
              className="flex-1 flex items-center justify-center gap-2 border border-gray-200 bg-white text-secondary px-4 py-3 rounded-xl shadow-sm hover:bg-gray-50 transition-colors font-medium"
            >
              <CalendarCheck className="w-5 h-5 text-gray-500" />
              Sync with Outlook
            </button>
          </div>
          {synced && (
            <p className="text-sm font-medium text-tertiary text-center bg-tertiary/10 py-2 rounded-lg">
              Successfully synced with {synced}
            </p>
          )}
        </div>

        {/* Right Column: Preview */}
        <div className="bg-[var(--card-bg)] shadow-[var(--card-shadow)] rounded-2xl p-8 border border-[var(--nav-border)]">
          <h2 className="flex items-center text-xl font-bold text-secondary border-b pb-4 mb-6">
            <FileText className="w-6 h-6 mr-2 text-primary" />
            Preview
          </h2>
          
          <ul className="flex flex-col gap-4">
            <li className="p-4 rounded-xl bg-neutral/40 border border-gray-100 flex flex-col">
              <strong className="text-secondary text-lg">Advanced Metallics 101</strong>
              <span className="text-sm text-gray-600 mt-1">09:00 AM — Hall C (Prof. Sterling)</span>
            </li>
            <li className="p-4 rounded-xl bg-neutral/40 border border-gray-100 flex flex-col">
              <strong className="text-secondary text-lg">Workshop Lab: Casting</strong>
              <span className="text-sm text-gray-600 mt-1">11:30 AM — Basement Forge (Instructor Thorne)</span>
            </li>
            <li className="p-4 rounded-xl bg-neutral/40 border border-gray-100 flex flex-col">
              <strong className="text-secondary text-lg">Structural Integrity Seminar</strong>
              <span className="text-sm text-gray-600 mt-1">02:00 PM — Virtual Session (Zoom)</span>
            </li>
          </ul>

          <button
            onClick={handleConfirm}
            className="mt-8 w-full bg-tertiary text-white py-3 rounded-xl font-semibold shadow-sm hover:opacity-90 transition-opacity"
          >
            Confirm Timetable
          </button>
          {confirmed && (
            <p className="mt-4 text-center font-medium text-tertiary">
              Timetable confirmed and saved!
            </p>
          )}
        </div>
      </div>

      {/* Help Section */}
      <div className="mt-8 flex items-start gap-3 bg-neutral/50 border border-gray-200 p-5 rounded-xl text-secondary">
        <HelpCircle className="w-6 h-6 text-primary flex-shrink-0 mt-0.5" />
        <div>
          <h3 className="font-semibold mb-1">Need a Hand?</h3>
          <p className="text-sm text-gray-600">
            Our OCR engine can handle complex academic PDFs. Support can calibrate schedules within 24 hours.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Timetable;