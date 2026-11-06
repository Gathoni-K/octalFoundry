import { useRef, useState } from "react";
import { FileImage, Loader2, Upload, X } from "lucide-react";

interface UploadDropzoneProps {
  accept?: string;
  disabled?: boolean;
  onSubmit: (files: File[]) => void;
  submitting?: boolean;
  submitLabel?: string;
}

export default function UploadDropzone({
  accept = "image/*",
  disabled = false,
  onSubmit,
  submitting = false,
  submitLabel = "Submit",
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const addFiles = (selected: FileList | null) => {
    if (!selected?.length) return;
    setFiles(Array.from(selected));
  };

  const removeFile = (index: number) => {
    setFiles((current) => current.filter((_, fileIndex) => fileIndex !== index));
  };

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          addFiles(event.dataTransfer.files);
        }}
        className={`flex min-h-44 flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
          isDragging
            ? "border-primary bg-primary/10"
            : "border-[var(--nav-border)] bg-[var(--bg-app)] hover:border-primary/50"
        } disabled:cursor-not-allowed disabled:opacity-50`}
      >
        <Upload size={24} className="mb-3 text-primary" aria-hidden="true" />
        <span className="text-sm font-bold text-[var(--text-app)]">
          Drop your work here or click to browse
        </span>
        <span className="mt-1 text-xs text-[var(--text-app)]/45">
          Image files are supported
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple
        hidden
        onChange={(event) => addFiles(event.target.files)}
      />

      {files.length > 0 && (
        <div className="flex flex-col gap-2" aria-live="polite">
          {files.map((file, index) => (
            <div
              key={`${file.name}-${index}`}
              className="flex items-center gap-2 rounded-xl border border-[var(--nav-border)] bg-[var(--card-bg)] px-3 py-2 text-sm text-[var(--text-app)]"
            >
              <FileImage size={16} className="text-primary" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate">{file.name}</span>
              <button
                type="button"
                onClick={() => removeFile(index)}
                className="rounded-md p-1 text-[var(--text-app)]/50 hover:text-red-500"
                aria-label={`Remove ${file.name}`}
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          ))}
          <button
            type="button"
            disabled={disabled || submitting}
            onClick={() => onSubmit(files)}
            className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            {submitting ? "Submitting..." : submitLabel}
          </button>
        </div>
      )}
    </div>
  );
}
