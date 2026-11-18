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
  Download, 
  X
} from 'lucide-react';
import { getResources, uploadResource } from '../api/resources';
import type { ResourceDocument } from '../api/resources';
import { supabase } from '../lib/supabaseClient';

const Resources: React.FC = () => {
  const [files, setFiles] = useState<ResourceDocument[]>([]);
  const [loading, setLoading] = useState(true);
  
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
    try {
      const data = await getResources();
      setFiles(data);
    } catch (error) {
      console.error("Failed to fetch resources", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadFileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFileName.trim() || !selectedFile) return;

    setIsUploading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('You must be logged in to upload a resource.');

      const safeFileName = selectedFile.name.replace(/[^\w.-]+/g, '-');
      const filePath = `${session.user.id}/${crypto.randomUUID()}-${safeFileName}`;
      const { error: uploadError } = await supabase.storage
        .from('resource-documents')
        .upload(filePath, selectedFile);

      if (uploadError) throw uploadError;

      const doc = await uploadResource(newFileName, filePath);
      setFiles([doc, ...files]);
      setNewFileName('');
      setSelectedFile(null);
      setIsUploadModalOpen(false);
    } catch (error) {
      console.error("Failed to upload resource", error);
      const message = error instanceof Error ? error.message : 'Unknown upload error';
      alert(`Failed to upload resource: ${message}`);
    } finally {
      setIsUploading(false);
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
    <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-700">
      
      {/* HEADER SECTION */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-tertiary/10 text-tertiary tracking-wider uppercase">
            Library & Archives
          </span>
          <h1 className="text-4xl font-extrabold italic tracking-tight text-[var(--text-app)] mt-2">
            Resource Management
          </h1>
          <p className="text-[var(--text-app)]/60 mt-1 max-w-2xl text-sm leading-relaxed">
            Centralized forge for your academic assets. Every document, note, and research paper organized for peak performance.
          </p>
        </div>
        <div className="flex items-center gap-3 self-start md:self-center">
          <button 
            onClick={() => setIsUploadModalOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold shadow-lg shadow-primary/20 hover:translate-y-[-1px] hover:shadow-xl hover:shadow-primary/30 active:scale-95 transition-all cursor-pointer"
          >
            <Upload size={16} />
            Upload Resource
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

          {loading ? (
            <div className="text-center py-12 bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl animate-pulse">
               <div className="h-10 bg-[var(--bg-app)] rounded-xl w-3/4 mx-auto mb-4"></div>
               <div className="h-10 bg-[var(--bg-app)] rounded-xl w-3/4 mx-auto"></div>
            </div>
          ) : files.length === 0 ? (
            /* TRUE EMPTY STATE — no uploads at all */
            <div className="flex flex-col items-center justify-center gap-5 py-16 px-6 bg-[var(--card-bg)] border-2 border-dashed border-[var(--nav-border)] rounded-2xl text-center">
              <div className="p-4 bg-tertiary/10 rounded-2xl">
                <FileText size={36} className="text-tertiary" />
              </div>
              <div className="space-y-1.5">
                <p className="text-base font-bold text-[var(--text-app)]">No resources uploaded yet</p>
                <p className="text-sm text-[var(--text-app)]/55 max-w-sm leading-relaxed">
                  Upload your syllabus, lecture notes, or past papers to get personalised practice questions powered by AI.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(true)}
                className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold shadow-lg shadow-primary/20 hover:-translate-y-[1px] hover:shadow-primary/30 active:scale-95 transition-all"
              >
                <Upload size={15} />
                Upload Your First Resource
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
                  <div className="flex items-center gap-4">
                    <div className="p-2.5 bg-[var(--text-app)]/5 rounded-xl">
                      {getFileIcon(file.title)}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-[var(--text-app)] hover:text-primary transition-colors cursor-pointer">
                        {file.title}
                      </h4>
                      <p className="text-[10px] text-[var(--text-app)]/50 mt-0.5 font-semibold uppercase">
                        Status: <span className={file.status === 'ready' ? 'text-green-500' : 'text-orange-500'}>{file.status}</span> • Uploaded {new Date(file.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <a 
                      href="#"
                      onClick={(e) => e.preventDefault()}
                      className="p-2 text-[var(--text-app)]/30 hover:text-primary rounded-lg hover:bg-[var(--text-app)]/5 transition-all cursor-pointer"
                      title="Download File"
                    >
                      <Download size={15} />
                    </a>
                  </div>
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
                  <div className="flex items-start justify-between">
                    <div className="p-2.5 bg-[var(--text-app)]/5 rounded-xl">
                      {getFileIcon(file.title)}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-bold text-sm text-[var(--text-app)] line-clamp-1 hover:text-primary cursor-pointer transition-colors">
                      {file.title}
                    </h4>
                    <p className="text-[10px] text-[var(--text-app)]/40 mt-1 font-bold uppercase">
                       <span className={file.status === 'ready' ? 'text-green-500' : 'text-orange-500'}>{file.status}</span>
                    </p>
                    <div className="flex justify-between items-center mt-3 pt-2 border-t border-[var(--nav-border)]/50 text-[9px] text-[var(--text-app)]/50 font-medium">
                      <span>{new Date(file.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>



      {/* UPLOAD FILE MODAL */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[var(--card-bg)] w-full max-w-md rounded-2xl border border-[var(--nav-border)] shadow-2xl p-6 relative animate-in zoom-in-95 duration-200">
            <button 
              onClick={() => setIsUploadModalOpen(false)}
              className="absolute top-4 right-4 text-[var(--text-app)]/40 hover:text-[var(--text-app)] p-1 rounded-lg hover:bg-[var(--text-app)]/5 cursor-pointer animate-none"
            >
              <X size={18} />
            </button>
            
            <h3 className="text-lg font-bold text-[var(--text-app)] mb-4 flex items-center gap-2">
              <Upload className="text-primary" size={20} />
              Upload Academic Asset
            </h3>

            <form onSubmit={handleUploadFileSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[var(--text-app)]/60 uppercase tracking-wider mb-1.5">
                  File Title
                </label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Fluid_Dynamics_Review.pdf"
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--nav-border)] text-sm text-[var(--text-app)] focus:outline-none focus:border-primary/50"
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
                className={`border-2 border-dashed border-[var(--nav-border)] rounded-2xl p-6 flex flex-col items-center justify-center gap-2 hover:bg-[var(--text-app)]/[0.02] transition-colors cursor-pointer ${isDragging ? 'bg-[var(--text-app)]/[0.05]' : ''}`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  hidden
                  onChange={(e) => handleFileSelection(e.target.files?.[0])}
                />
                <Upload className="w-8 h-8 text-[var(--text-app)]/30 animate-bounce" />
                <span className="text-xs font-semibold text-[var(--text-app)]/70 text-center">{selectedFile?.name ?? 'Drag and drop file here or click to select'}</span>
                <span className="text-[10px] text-[var(--text-app)]/40">Max file size: 100MB</span>
              </div>

              <div className="flex gap-3 pt-4 border-t border-[var(--nav-border)]/50 justify-end">
                <button 
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="px-4 py-2 border border-[var(--nav-border)] rounded-xl text-xs font-bold hover:bg-[var(--text-app)]/5 cursor-pointer"
                  disabled={isUploading}
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={isUploading}
                  className="px-5 py-2 bg-primary text-white rounded-xl text-xs font-bold shadow-lg shadow-primary/20 hover:shadow-primary/30 cursor-pointer disabled:opacity-50"
                >
                  {isUploading ? 'Uploading...' : 'Upload Asset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Resources;
