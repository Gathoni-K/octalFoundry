import React, { useState } from "react";
import {
  Upload,
  CalendarDays,
  CalendarCheck,
  FileText,
  HelpCircle,
} from "lucide-react";
import { useModuleStore } from "../components/StoreGlobleState";
import { handleUpload } from "../components/HandleUpload";

const Timetable = () => {
  const [file, setFile] = useState<File | null>(null);
  const [synced, setSynced] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const modules = useModuleStore((state) => state.modules);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0] || null;
    setFile(selectedFile);
    if (selectedFile) {
      console.log("Selected file:", selectedFile.name);
    }
  };

  const handleSync = (provider: string) => {
    setSynced(provider);
    setConfirmed(false);
    console.log(`Syncing with ${provider}...`);
  };

  const handleConfirm = () => {
    setConfirmed(true);
    console.log("Timetable confirmed!");
  };

  return (
    <div className="flex-1 p-5">
      <h1 className="flex items-center text-2xl font-bold mb-2">
        <CalendarDays size={24} className="mr-2" />
        Timetable
      </h1>
      <p className="text-gray-500 mb-5">Upload and manage your timetable</p>

      <div className="flex gap-5 mb-5">
        {/* LEFT: Upload + Sync */}
        <div className="flex-1">
          <div className="border-2 border-dashed border-gray-300 p-8 text-center rounded-lg mb-5 bg-gray-50 text-gray-700">
            <Upload size={20} className="mx-auto mb-2" />
            <p>Drop your timetable here</p>

            <input
              type="file"
              accept=".pdf,.png,.jpeg,.jpg"
              onChange={handleFileChange}
              className="mt-3"
            />

            <button
              className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-md mt-3"
              onClick={() => handleUpload(file)}
            >
              Upload
            </button>

            {file && (
              <p className="text-sm text-gray-500 mt-2">Selected: {file.name}</p>
            )}
            <p className="text-sm text-gray-500 mt-2">
              Supports PDF, PNG, JPEG (max 10MB)
            </p>
          </div>

          <div className="flex gap-3 mb-5">
            <button
              className="bg-orange-500 hover:bg-orange-600 text-white px-3 py-2 rounded-md flex items-center gap-2"
              onClick={() => handleSync("Google")}
            >
              <CalendarCheck size={16} />
              Sync with Google
            </button>
            <button
              className="bg-orange-500 hover:bg-orange-600 text-white px-3 py-2 rounded-md flex items-center gap-2"
              onClick={() => handleSync("Outlook")}
            >
              <CalendarCheck size={16} />
              Sync with Outlook
            </button>
          </div>
          {synced && (
            <p className="text-green-600 font-medium">Synced with {synced}</p>
          )}
        </div>

        {/* RIGHT: Preview + Confirm */}
        <div className="flex-1">
          <div className="bg-gradient-to-b from-white to-gray-100 text-gray-900 p-5 rounded-lg">
            <h2 className="flex items-center mb-4 text-lg font-semibold">
              <FileText size={20} className="mr-2" />
              Preview
            </h2>
            <ul className="mb-4">
              {modules.length > 0 ? (
                modules.map((mod) => (
                  <li
                    key={mod.id}
                    className={`mb-2 p-3 rounded-md flex flex-col border-l-4 ${
                      mod.type === "lecture"
                        ? "border-orange-500"
                        : mod.type === "lab"
                        ? "border-blue-500"
                        : "border-green-500"
                    } ${mod.id % 2 === 0 ? "bg-gray-50" : "bg-white"}`}
                  >
                    <strong>{mod.name}</strong> — {mod.time} ({mod.location},{" "}
                    {mod.instructor})
                  </li>
                ))
              ) : (
                <p>No modules uploaded yet.</p>
              )}
            </ul>
            <button
              className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-md"
              onClick={handleConfirm}
            >
              Confirm Timetable
            </button>
            {confirmed && (
              <p className="mt-3 text-green-600 font-medium">
                Timetable confirmed!
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="bg-gray-50 p-4 rounded-lg text-gray-700">
        <h3 className="flex items-center mb-2 font-semibold">
          <HelpCircle size={18} className="mr-2" />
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
