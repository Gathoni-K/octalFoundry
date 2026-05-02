import React, { useState } from "react";
import "./Timetable.css";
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

  // Handle file selection
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0] || null;
    setFile(selectedFile);
    if (selectedFile) {
      console.log("Selected file:", selectedFile.name);
    }
  };

  // Placeholder upload action
  const handleUpload = () => {
    if (file) {
      console.log("Uploading:", file.name);
      // Later: send to backend or cloud storage
    } else {
      alert("No file selected!");
    }
  };

  // Sync with external provider
  const handleSync = (provider: string) => {
    setSynced(provider);
    setConfirmed(false);
    console.log(`Syncing with ${provider}...`);
  };

  // Confirm timetable
  const handleConfirm = () => {
    setConfirmed(true);
    console.log("Timetable confirmed!");
  };

  return (
    <div className="page timetable">
      <h1>
        <CalendarDays size={24} style={{ marginRight: "8px" }} />
        Timetable
      </h1>
      <p className="subtitle">Upload and manage your timetable</p>

      {/* Two-column layout */}
      <div className="timetable-layout">
        {/* LEFT: Upload + Sync */}
        <div className="timetable-left">
          <div className="upload-section">
            <Upload size={20} />
            <p>Drop your timetable here</p>

            <input
              type="file"
              accept=".pdf,.png,.jpeg,.jpg"
              onChange={handleFileChange}
              className="file-input"
            />

            <button className="upload-btn" onClick={handleUpload}>
              Upload
            </button>

            {file && <p className="file-info">Selected: {file.name}</p>}
            <p className="file-info">Supports PDF, PNG, JPEG (max 10MB)</p>
          </div>

          <div className="sync-buttons">
            <button className="sync-btn" onClick={() => handleSync("Google")}>
              <CalendarCheck size={16} />
              Sync with Google
            </button>
            <button className="sync-btn" onClick={() => handleSync("Outlook")}>
              <CalendarCheck size={16} />
              Sync with Outlook
            </button>
          </div>
          {synced && <p className="sync-status">Synced with {synced}</p>}
        </div>

        {/* RIGHT: Preview + Confirm */}
        <div className="timetable-right">
          <div className="preview">
            <h2>
              <FileText size={20} style={{ marginRight: "8px" }} />
              Preview
            </h2>
            <ul>
              <li>
                <strong>Advanced Metallics 101</strong> — 09:00 AM (Hall C, Prof.
                Sterling)
              </li>
              <li>
                <strong>Workshop Lab: Casting</strong> — 11:30 AM (Basement
                Forge, Instructor Thorne)
              </li>
              <li>
                <strong>Structural Integrity Seminar</strong> — 02:00 PM
                (Virtual Session, Zoom)
              </li>
            </ul>
            <button className="confirm-btn" onClick={handleConfirm}>
              Confirm Timetable
            </button>
            {confirmed && <p className="confirm-status">Timetable confirmed!</p>}
          </div>
        </div>
      </div>

      {/* FULL-WIDTH Help Section */}
      <div className="help-section">
        <h3>
          <HelpCircle size={18} style={{ marginRight: "6px" }} />
          Need a Hand?
        </h3>
        <p>
          Our OCR engine can handle complex academic PDFs. Support can calibrate
          schedules within 24 hours.
        </p>
      </div>
    </div>
  );
};

export default Timetable;
