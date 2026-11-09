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
        className={`flex min-h-40 sm:min-h-44 w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-4 sm:p-6 text-center transition-colors ${
          isDragging
            ? "border-primary bg-primary/10"
            : "border-[var(--nav-border)] bg-[var(--bg-app)] hover:border-primary/50"
        } disabled:cursor-not-allowed disabled:opacity-50`}
      >
        <Upload size={24} className="mb-2.5 sm:mb-3 text-primary shrink-0" aria-hidden="true" />
        <span className="text-sm sm:text-base font-bold text-[var(--text-app)]">
          <span className="hidden md:inline">Drop your work here or </span>
          <span>Tap to browse or take photo</span>
        </span>
        <span className="mt-1 text-xs text-[var(--text-app)]/55">
          PNG, JPEG images supported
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
              className="flex items-center gap-2 rounded-xl border border-[var(--nav-border)] bg-[var(--card-bg)] px-3 py-1.5 text-sm text-[var(--text-app)]"
            >
              <FileImage size={18} className="text-primary shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-xs sm:text-sm font-medium">{file.name}</span>
              <button
                type="button"
                onClick={() => removeFile(index)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[var(--text-app)]/60 hover:text-red-500 active:bg-red-500/10 transition-colors"
                aria-label={`Remove ${file.name}`}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          ))}
          <button
            type="button"
            disabled={disabled || submitting}
            onClick={() => onSubmit(files)}
            className="mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-orange-600 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting && <Loader2 size={16} className="animate-spin" aria-hidden="true" />}
            {submitting ? "Submitting..." : submitLabel}
          </button>
        </div>
      )}
    </div>
  );
}
