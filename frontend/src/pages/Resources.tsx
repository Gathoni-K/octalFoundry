import React, { useState, useEffect, useRef } from 'react';
import { 
  FileText, 
  Video, 
  FileCode, 
  FileSpreadsheet,
  File, 
  Upload, 
  List, 
  Grid, 
  Search,
  RefreshCw,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { getResources, uploadResource, getResourceSignedUrl } from '../api/resources';
import type { ResourceDocument } from '../api/resources';
import { ApiError } from '../lib/apiClient';
import { supabase } from '../lib/supabaseClient';
import ResponsiveDialog from '../components/ResponsiveDialog';

const MAX_FILE_SIZE_MB = 50;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

function isPdfFile(file: File): boolean {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

function formatUploadError(error: unknown): string {
  if (error instanceof ApiError && error.code) {
    if (error.code === 'UNKNOWN_ERROR' || error.code === 'INTERNAL_ERROR') {
      return 'The connection was interrupted or the server had a problem. Your file may still be processing. Check the list in a minute before uploading again.';
    }
    return error.message;
  }

  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof error === 'object' &&
          error !== null &&
          'message' in error &&
          typeof (error as { message?: unknown }).message === 'string'
        ? (error as { message: string }).message
        : '';

  const lower = rawMessage.toLowerCase();
  if (
    lower.includes('maximum allowed size') ||
    lower.includes('payload too large') ||
    lower.includes('file size') ||
    lower.includes('too large') ||
    lower.includes('413')
  ) {
    return `File is too large. Maximum file size is ${MAX_FILE_SIZE_MB}MB.`;
  }
  if (
    lower.includes('failed to fetch') ||
    lower.includes('network') ||
    lower.includes('load failed') ||
    lower.includes('timeout') ||
    lower.includes('timed out') ||
    lower.includes('aborted')
  ) {
    return 'The connection was interrupted. Your file may still be processing. Check the list in a minute before uploading again.';
  }
  if (
    lower.includes('unauthorized') ||
    lower.includes('401') ||
    lower.includes('403') ||
    lower.includes('jwt') ||
    lower.includes('row-level security')
  ) {
    return 'Your session expired or you do not have permission to upload. Please sign in again.';
  }
  return rawMessage || 'Upload failed. Please try again.';
}

const Resources: React.FC = () => {
  const [files, setFiles] = useState<ResourceDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [openingFileId, setOpeningFileId] = useState<string | null>(null);
  const [openError, setOpenError] = useState<string | null>(null);
  
  // Filtering & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  // Modal States
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  
  // Form values
  const [newFileName, setNewFileName] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchResources();
  }, []);

  const fetchResources = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getResources();
      setFiles(data);
    } catch (error) {
      console.error("Failed to fetch resources", error);
      setLoadError("Could not load your resources. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleUploadFileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFileName.trim() || !selectedFile) return;

    if (!isPdfFile(selectedFile)) {
      setUploadError('Only PDF files are supported.');
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE_BYTES) {
      setUploadError(`File exceeds the ${MAX_FILE_SIZE_MB}MB limit.`);
      return;
    }

    setIsUploading(true);
    setUploadError(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('You must be logged in to upload a resource.');

      const safeFileName = selectedFile.name.replace(/[^\w.-]+/g, '-');
      const filePath = `${session.user.id}/${crypto.randomUUID()}-${safeFileName}`;
      const { error: uploadError } = await supabase.storage
        .from('resource-documents')
        .upload(filePath, selectedFile);

      if (uploadError) throw uploadError;

      await uploadResource(newFileName, filePath);
      setNewFileName('');
      setSelectedFile(null);
      setIsUploadModalOpen(false);
    } catch (error) {
      console.error("Upload error:", error);
      setUploadError(formatUploadError(error));
    } finally {
      setIsUploading(false);
      void fetchResources();
    }
  };

  const handleOpenFile = async (id: string) => {
    setOpeningFileId(id);
    setOpenError(null);
    try {
      const { signedUrl } = await getResourceSignedUrl(id);
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not open this file. Please try again.';
      setOpenError(message);
    } finally {
      setOpeningFileId(null);
    }
  };

  const handleFileSelection = (file: File | undefined) => {
    if (!file) return;
    setSelectedFile(file);
    if (!newFileName.trim()) setNewFileName(file.name);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFileSelection(e.dataTransfer.files[0]);
  };

  // Search filtered files list
  const filteredRecentFiles = files.filter(file => {
    if (searchQuery && !file.title.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    return true;
  });

  const getFileIcon = (title: string) => {
    const t = title.toLowerCase();
    if (t.endsWith('.pdf')) return <FileText className="text-red-500 w-5 h-5" />;
    if (t.endsWith('.docx') || t.endsWith('.doc')) return <FileText className="text-blue-500 w-5 h-5" />;
    if (t.endsWith('.mp4')) return <Video className="text-purple-500 w-5 h-5" />;
    if (t.endsWith('.xlsx') || t.endsWith('.xls')) return <FileSpreadsheet className="text-emerald-500 w-5 h-5" />;
    if (t.endsWith('.dwg') || t.endsWith('.ts') || t.endsWith('.js')) return <FileCode className="text-orange-500 w-5 h-5" />;
    return <File className="text-gray-400 w-5 h-5" />;
  };


  return (
    <div className="space-y-6">
      
      {/* HEADER SECTION */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-app)]">
            Resources
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1 max-w-2xl">
            Keep your lecture notes, syllabi, and past papers in one place.
          </p>
        </div>
        <div className="flex items-center gap-3 self-start md:self-center">
          <button 
            type="button"
            onClick={() => {
              setUploadError(null);
              setIsUploadModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-primary hover:bg-primary-hover text-white rounded-lg text-sm font-medium transition-colors cursor-pointer"
          >
            <Upload size={16} aria-hidden="true" />
            <span>Upload file</span>
          </button>
        </div>
      </header>

      {/* SEARCH AND FILTER BAR */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-[var(--card-bg)] p-4 rounded-2xl border border-[var(--nav-border)] shadow-[var(--card-shadow)]">
        <div className="relative w-full sm:max-w-xs">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-app)]/45" />
          <input 
            type="text"
            placeholder="Search files..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--nav-border)] text-sm text-[var(--text-app)] focus:outline-none focus:border-primary/50 transition-colors"
          />
        </div>
      </div>

      {/* RECENT FILES CONTAINER */}
      <div className="space-y-6">

          <div className="flex items-center justify-between border-b border-[var(--nav-border)] pb-3">
            <h2 className="text-lg font-bold tracking-tight text-[var(--text-app)] flex items-center gap-2">
              <span className="w-1.5 h-4 bg-tertiary rounded-full"></span>
              DOCUMENTS
            </h2>
            <div className="flex items-center gap-2 bg-[var(--text-app)]/5 p-1 rounded-lg border border-[var(--nav-border)]">
              <button 
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-md transition-all cursor-pointer ${viewMode === 'grid' ? 'bg-[var(--card-bg)] text-primary shadow-sm' : 'text-[var(--text-app)]/50 hover:text-[var(--text-app)]'}`}
                aria-label="Grid View"
              >
                <Grid size={14} />
              </button>
              <button 
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-md transition-all cursor-pointer ${viewMode === 'list' ? 'bg-[var(--card-bg)] text-primary shadow-sm' : 'text-[var(--text-app)]/50 hover:text-[var(--text-app)]'}`}
                aria-label="List View"
              >
                <List size={14} />
              </button>
            </div>
          </div>

          {openError && (
            <div role="alert" className="mb-4 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-3">
              <span>{openError}</span>
              <button
                type="button"
                onClick={() => setOpenError(null)}
                className="text-xs font-medium underline shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {loading ? (
            <div className="text-center py-12 bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-xl animate-pulse">
               <div className="h-10 bg-[var(--card-muted)] rounded-lg w-3/4 mx-auto mb-4"></div>
               <div className="h-10 bg-[var(--card-muted)] rounded-lg w-3/4 mx-auto"></div>
            </div>
          ) : loadError ? (
            <div role="alert" className="flex flex-col items-center justify-center gap-4 py-12 px-6 bg-[var(--card-bg)] border border-red-300 dark:border-red-800 rounded-xl text-center">
              <p className="text-sm text-red-700 dark:text-red-300">{loadError}</p>
              <button
                type="button"
                onClick={() => void fetchResources()}
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-lg border border-[var(--nav-border)] text-sm font-medium text-[var(--text-app)] hover:bg-[var(--card-muted)] cursor-pointer"
              >
                <RefreshCw size={14} aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          ) : files.length === 0 ? (
            /* TRUE EMPTY STATE — no uploads at all */
            <div className="flex flex-col items-center justify-center gap-4 py-14 px-6 bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-xl text-center shadow-[var(--card-shadow)]">
              <div className="p-3 bg-[var(--card-muted)] rounded-xl">
                <FileText size={28} className="text-[var(--text-muted)]" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-[var(--text-app)]">Your study library is empty</h3>
                <p className="text-sm text-[var(--text-muted)] max-w-sm">
                  Upload your syllabus, lecture notes, or past papers here so you can reference them while studying.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setUploadError(null);
                  setIsUploadModalOpen(true);
                }}
                className="flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-primary hover:bg-primary-hover text-white rounded-lg text-sm font-medium transition-colors cursor-pointer"
              >
                <Upload size={15} aria-hidden="true" />
                <span>Upload your first file</span>
              </button>
            </div>
          ) : filteredRecentFiles.length === 0 ? (
            /* SEARCH EMPTY STATE — uploads exist but nothing matches */
            <div className="text-center py-12 bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl">
              <Search size={30} className="mx-auto text-[var(--text-app)]/20 mb-3" />
              <p className="text-sm font-semibold text-[var(--text-app)]/60">No files match "{searchQuery}"</p>
              <p className="mt-1 text-xs text-[var(--text-app)]/40">Try a different search term.</p>
            </div>
          ) : viewMode === 'list' ? (
            /* LIST VIEW MODE */
            <div className="space-y-4">
              {filteredRecentFiles.map((file) => (
                <div 
                  key={file.id}
                  className={`bg-[var(--card-bg)] p-4 rounded-xl border border-[var(--nav-border)] border-l-[4px] border-l-primary shadow-[var(--card-shadow)] flex items-center justify-between hover:translate-x-1 transition-all duration-200`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="p-2.5 bg-[var(--card-muted)] rounded-xl shrink-0">
                      {getFileIcon(file.title)}
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-semibold text-sm text-[var(--text-app)] truncate">
                        {file.title}
                      </h4>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        <span className={file.status === 'ready' ? 'text-green-600 dark:text-green-400' : file.status === 'failed' ? 'text-red-600 dark:text-red-400 font-medium' : 'text-amber-600 dark:text-amber-400'}>{file.status === 'failed' ? 'Failed' : file.status}</span> · Uploaded {new Date(file.createdAt).toLocaleDateString()}
                      </p>
                      {file.status === 'failed' && file.errorMessage && (
                        <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                          {file.errorMessage}
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={openingFileId === file.id}
                    onClick={() => void handleOpenFile(file.id)}
                    aria-label={`Open ${file.title}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-lg border border-[var(--nav-border)] text-xs font-medium text-[var(--text-app)] hover:bg-[var(--card-muted)] transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                  >
                    {openingFileId === file.id ? (
                      <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <ExternalLink size={14} aria-hidden="true" />
                    )}
                    <span>{openingFileId === file.id ? 'Opening...' : 'Open'}</span>
                  </button>
                </div>
              ))}
            </div>
          ) : (
            /* GRID VIEW MODE */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredRecentFiles.map((file) => (
                <div 
                  key={file.id}
                  className={`bg-[var(--card-bg)] p-4 rounded-xl border border-[var(--nav-border)] border-l-[4px] border-l-primary shadow-[var(--card-shadow)] flex flex-col justify-between gap-4 hover:translate-y-[-2px] hover:shadow-md transition-all duration-200`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="p-2.5 bg-[var(--text-app)]/5 rounded-xl">
                      {getFileIcon(file.title)}
                    </div>
                    <button
                      type="button"
                      disabled={openingFileId === file.id}
                      onClick={() => void handleOpenFile(file.id)}
                      aria-label={`Open ${file.title}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] rounded-lg border border-[var(--nav-border)] text-xs font-medium text-[var(--text-app)] hover:bg-[var(--card-muted)] transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                    >
                      {openingFileId === file.id ? (
                        <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                      ) : (
                        <ExternalLink size={14} aria-hidden="true" />
                      )}
                      <span>{openingFileId === file.id ? 'Opening...' : 'Open'}</span>
                    </button>
                  </div>

                  <div>
                    <h4 className="font-bold text-sm text-[var(--text-app)] line-clamp-1 hover:text-primary cursor-pointer transition-colors">
                      {file.title}
                    </h4>
                    <p className="text-[10px] text-[var(--text-app)]/40 mt-1 font-bold uppercase">
                       <span className={file.status === 'ready' ? 'text-green-500' : file.status === 'failed' ? 'text-red-600 dark:text-red-400' : 'text-orange-500'}>{file.status === 'failed' ? 'Failed' : file.status}</span>
                    </p>
                    {file.status === 'failed' && file.errorMessage && (
                      <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                        {file.errorMessage}
                      </p>
                    )}
                    <div className="flex justify-between items-center mt-3 pt-2 border-t border-[var(--nav-border)]/50 text-[9px] text-[var(--text-app)]/50 font-medium">
                      <span>{new Date(file.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>



      <ResponsiveDialog
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        title="Upload file"
        titleId="upload-resource-title"
        disableDismiss={isUploading}
      >
            <form onSubmit={handleUploadFileSubmit} className="space-y-4">
              <div>
                <label htmlFor="resource-title-input" className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
                  File title
                </label>
                <input 
                  id="resource-title-input"
                  type="text" 
                  required
                  placeholder="e.g. Probability_Notes.pdf"
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  className="w-full px-3 py-2.5 min-h-[44px] rounded-lg bg-[var(--bg-app)] border border-[var(--nav-border)] text-sm text-[var(--text-app)] focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>

              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`border-2 border-dashed border-[var(--nav-border)] rounded-xl p-6 flex flex-col items-center justify-center gap-2 hover:bg-[var(--card-muted)] transition-colors cursor-pointer ${isDragging ? 'bg-[var(--card-muted)]' : ''}`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  hidden
                  onChange={(e) => handleFileSelection(e.target.files?.[0])}
                />
                <Upload className="w-7 h-7 text-[var(--text-muted)]" aria-hidden="true" />
                <span className="text-xs font-medium text-[var(--text-app)] text-center">{selectedFile?.name ?? 'Click or drag a file here'}</span>
                <span className="text-xs text-[var(--text-muted)]">Maximum file size: {MAX_FILE_SIZE_MB}MB. PDFs only.</span>
              </div>

              {isUploading && (
                <p className="text-xs text-[var(--text-muted)] flex items-center gap-2">
                  <Loader2 size={14} className="animate-spin shrink-0" aria-hidden="true" />
                  <span>Uploading and processing. This can take up to a minute for large files.</span>
                </p>
              )}

              {uploadError && (
                <p role="alert" className="text-xs text-red-600 dark:text-red-400">
                  {uploadError}
                </p>
              )}

              <div className="flex gap-2 pt-2 border-t border-[var(--nav-border)] justify-end">
                <button 
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="px-4 py-2 min-h-[44px] border border-[var(--nav-border)] rounded-lg text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--card-muted)] cursor-pointer"
                  disabled={isUploading}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={isUploading}
                  className="px-4 py-2 min-h-[44px] bg-primary hover:bg-primary-hover text-white rounded-lg text-sm font-medium cursor-pointer disabled:opacity-50"
                >
                  {isUploading ? 'Uploading...' : 'Upload'}
                </button>
              </div>
            </form>
      </ResponsiveDialog>

    </div>
  );
};

export default Resources;
