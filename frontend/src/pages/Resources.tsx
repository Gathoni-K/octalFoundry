import React, { useState } from 'react';
import { 
  Folder, 
  FolderOpen, 
  FileText, 
  Video, 
  FileCode, 
  FileSpreadsheet,
  File, 
  HardDrive, 
  Upload, 
  List, 
  Grid, 
  Search, 
  Star, 
  Trash2, 
  Download, 
  ArrowLeft, 
  X, 
  FolderPlus,
  LockKeyhole,
  Lock
} from 'lucide-react';

interface MockFile {
  id: string;
  name: string;
  folderId: string;
  folderName: string;
  size: string;
  uploadedAt: string;
  type: 'pdf' | 'docx' | 'mp4' | 'xlsx' | 'dwg' | 'other';
  starred: boolean;
  leftAccentColor: string;
}

interface MockFolder {
  id: string; // e.g. ME-04
  name: string;
  documentsCount: number;
  notesCount: number;
  color: 'orange' | 'teal' | 'amber' | 'slate';
  locked: boolean;
  progress?: number; // Advanced Calculus progress bar
  avatars?: string[]; // Mechanical Engineering avatars
  dots?: boolean; // Thermodynamics dots
  starred: boolean;
}

const initialFolders: MockFolder[] = [
  { 
    id: 'ME-04', 
    name: 'Mechanical Engineering', 
    documentsCount: 12, 
    notesCount: 4, 
    color: 'orange', 
    locked: false, 
    avatars: ['AJ', 'MS', 'LW'],
    starred: true 
  },
  { 
    id: 'AC-09', 
    name: 'Advanced Calculus', 
    documentsCount: 8, 
    notesCount: 2, 
    color: 'teal', 
    locked: false, 
    progress: 65,
    starred: false 
  },
  { 
    id: 'TD-01', 
    name: 'Thermodynamics', 
    documentsCount: 24, 
    notesCount: 12, 
    color: 'amber', 
    locked: false, 
    dots: true,
    starred: true 
  },
  { 
    id: 'CS-05', 
    name: 'Circuits & Systems', 
    documentsCount: 5, 
    notesCount: 1, 
    color: 'slate', 
    locked: true,
    starred: false 
  }
];

const initialFiles: MockFile[] = [
  {
    id: 'f1',
    name: '2023_Final_Exam_Prep.pdf',
    folderId: 'ME-04',
    folderName: 'Mechanical Engineering',
    size: '2.4 MB',
    uploadedAt: '2 days ago',
    type: 'pdf',
    starred: true,
    leftAccentColor: 'border-l-[4px] border-primary'
  },
  {
    id: 'f2',
    name: 'Lecture_Notes_Week_14_Calculus.docx',
    folderId: 'AC-09',
    folderName: 'Advanced Calculus',
    size: '1.1 MB',
    uploadedAt: '4 hours ago',
    type: 'docx',
    starred: false,
    leftAccentColor: 'border-l-[4px] border-tertiary'
  },
  {
    id: 'f3',
    name: 'Thermodynamics_Seminar_Recording.mp4',
    folderId: 'TD-01',
    folderName: 'Thermodynamics',
    size: '45.9 MB',
    uploadedAt: '1 week ago',
    type: 'mp4',
    starred: true,
    leftAccentColor: 'border-l-[4px] border-amber-500'
  },
  {
    id: 'f4',
    name: 'CAD_Layout_Draft_v2.dwg',
    folderId: 'ME-04',
    folderName: 'Mechanical Engineering',
    size: '14.2 MB',
    uploadedAt: '3 days ago',
    type: 'dwg',
    starred: false,
    leftAccentColor: 'border-l-[4px] border-primary'
  },
  {
    id: 'f5',
    name: 'Integration_Cheat_Sheet.pdf',
    folderId: 'AC-09',
    folderName: 'Advanced Calculus',
    size: '950 KB',
    uploadedAt: '1 day ago',
    type: 'pdf',
    starred: true,
    leftAccentColor: 'border-l-[4px] border-tertiary'
  }
];

const Resources: React.FC = () => {
  const [folders, setFolders] = useState<MockFolder[]>(initialFolders);
  const [files, setFiles] = useState<MockFile[]>(initialFiles);
  
  // Navigation states
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  
  // Filtering & Search
  const [folderFilter, setFolderFilter] = useState<'all' | 'starred' | 'recent'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  // Modal States
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isLockedAlertOpen, setIsLockedAlertOpen] = useState(false);
  
  // Form values
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderId, setNewFolderId] = useState('');
  const [newFolderColor, setNewFolderColor] = useState<'orange' | 'teal' | 'amber' | 'slate'>('orange');
  const [newFolderLocked, setNewFolderLocked] = useState(false);

  const [newFileName, setNewFileName] = useState('');
  const [newFileFolderId, setNewFileFolderId] = useState('');
  const [newFileType, setNewFileType] = useState<'pdf' | 'docx' | 'mp4' | 'xlsx' | 'dwg' | 'other'>('pdf');
  const [newFileSize, setNewFileSize] = useState('1.5 MB');

  // Handlers
  const handleToggleStarFile = (fileId: string) => {
    setFiles(files.map(f => f.id === fileId ? { ...f, starred: !f.starred } : f));
  };

  const handleToggleStarFolder = (e: React.MouseEvent, folderId: string) => {
    e.stopPropagation(); // Prevent opening folder
    setFolders(folders.map(f => f.id === folderId ? { ...f, starred: !f.starred } : f));
  };

  const handleDeleteFile = (fileId: string) => {
    setFiles(files.filter(f => f.id !== fileId));
  };

  const handleFolderClick = (folder: MockFolder) => {
    if (folder.locked) {
      setIsLockedAlertOpen(true);
    } else {
      setSelectedFolderId(folder.id);
    }
  };

  const handleCreateFolderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim() || !newFolderId.trim()) return;

    const newFolder: MockFolder = {
      id: newFolderId.toUpperCase(),
      name: newFolderName,
      documentsCount: 0,
      notesCount: 0,
      color: newFolderColor,
      locked: newFolderLocked,
      starred: false,
      ...(newFolderColor === 'teal' ? { progress: 0 } : {}),
      ...(newFolderColor === 'orange' ? { avatars: ['AJ'] } : {}),
      ...(newFolderColor === 'amber' ? { dots: true } : {})
    };

    setFolders([...folders, newFolder]);
    setNewFolderName('');
    setNewFolderId('');
    setNewFolderColor('orange');
    setNewFolderLocked(false);
    setIsFolderModalOpen(false);
  };

  const handleUploadFileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFileName.trim()) return;

    const targetFolder = folders.find(f => f.id === (newFileFolderId || folders[0].id));
    if (!targetFolder) return;

    let accent = 'border-l-[4px] border-primary';
    if (targetFolder.color === 'teal') accent = 'border-l-[4px] border-tertiary';
    if (targetFolder.color === 'amber') accent = 'border-l-[4px] border-amber-500';
    if (targetFolder.color === 'slate') accent = 'border-l-[4px] border-slate-500';

    const newFile: MockFile = {
      id: `f-${Date.now()}`,
      name: newFileName,
      folderId: targetFolder.id,
      folderName: targetFolder.name,
      size: newFileSize || '2.0 MB',
      uploadedAt: 'Just now',
      type: newFileType,
      starred: false,
      leftAccentColor: accent
    };

    setFiles([newFile, ...files]);
    
    // Update folder counts
    setFolders(folders.map(f => {
      if (f.id === targetFolder.id) {
        return {
          ...f,
          documentsCount: f.documentsCount + 1
        };
      }
      return f;
    }));

    setNewFileName('');
    setNewFileSize('1.5 MB');
    setIsUploadModalOpen(false);
  };

  // Filtering calculations
  const filteredFolders = folders.filter(folder => {
    // Search
    if (searchQuery && !folder.name.toLowerCase().includes(searchQuery.toLowerCase()) && !folder.id.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    // Filter type
    if (folderFilter === 'starred') return folder.starred;
    if (folderFilter === 'recent') return true; // Let's say all are recent or define custom logic
    return true;
  });

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'pdf':
        return <FileText className="text-red-500 w-5 h-5" />;
      case 'docx':
        return <FileText className="text-blue-500 w-5 h-5" />;
      case 'mp4':
        return <Video className="text-purple-500 w-5 h-5" />;
      case 'xlsx':
        return <FileSpreadsheet className="text-emerald-500 w-5 h-5" />;
      case 'dwg':
        return <FileCode className="text-orange-500 w-5 h-5" />;
      default:
        return <File className="text-gray-400 w-5 h-5" />;
    }
  };

  const getFolderIconColor = (color: 'orange' | 'teal' | 'amber' | 'slate') => {
    switch (color) {
      case 'orange':
        return {
          bg: 'bg-primary/10 text-primary',
          stroke: 'stroke-primary',
          iconColor: '#E67E22'
        };
      case 'teal':
        return {
          bg: 'bg-tertiary/10 text-tertiary',
          stroke: 'stroke-tertiary',
          iconColor: '#16A085'
        };
      case 'amber':
        return {
          bg: 'bg-amber-500/10 text-amber-500',
          stroke: 'stroke-amber-500',
          iconColor: '#D35400'
        };
      case 'slate':
        return {
          bg: 'bg-slate-400/10 text-slate-500',
          stroke: 'stroke-slate-500',
          iconColor: '#7F8C8D'
        };
    }
  };

  // Get active folder info if looking inside a folder
  const currentViewFolder = folders.find(f => f.id === selectedFolderId);
  const folderSpecificFiles = files.filter(f => f.folderId === selectedFolderId);

  // Search filtered files list
  const filteredRecentFiles = files.filter(file => {
    if (selectedFolderId && file.folderId !== selectedFolderId) return false;
    if (searchQuery && !file.name.toLowerCase().includes(searchQuery.toLowerCase()) && !file.folderName.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    return true;
  });

  // Calculate storage sizes dynamically
  const documentsSize = files.filter(f => f.type === 'pdf' || f.type === 'docx').length * 0.9 + 1.2;
  const mediaSize = files.filter(f => f.type === 'mp4').length * 15.0 + 2.2;
  const noteCountSize = folders.reduce((sum, f) => sum + f.notesCount, 0) * 0.1;
  const totalUsedStorage = parseFloat((documentsSize + mediaSize + noteCountSize).toFixed(1));
  const storagePercentage = Math.min(100, Math.round((totalUsedStorage / 15) * 100));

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
            onClick={() => setIsFolderModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-[var(--card-bg)] text-[var(--text-app)] border border-[var(--nav-border)] rounded-xl text-sm font-semibold shadow-sm hover:bg-[var(--text-app)]/5 active:scale-95 transition-all cursor-pointer"
          >
            <FolderPlus size={16} className="text-[var(--text-app)]/70" />
            New Folder
          </button>
          <button 
            onClick={() => {
              if (folders.length > 0) {
                setNewFileFolderId(folders[0].id);
              }
              setIsUploadModalOpen(true);
            }}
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
            placeholder="Search folders or files..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--nav-border)] text-sm text-[var(--text-app)] focus:outline-none focus:border-primary/50 transition-colors"
          />
        </div>

        {selectedFolderId && (
          <button 
            onClick={() => setSelectedFolderId(null)}
            className="flex items-center gap-2 text-sm font-semibold text-primary hover:underline self-start sm:self-auto cursor-pointer"
          >
            <ArrowLeft size={16} />
            Back to All Folders
          </button>
        )}
      </div>

      {/* FOLDER EXPLORATION SECTION */}
      {!selectedFolderId ? (
        <section className="space-y-6">
          <div className="flex items-center justify-between border-b border-[var(--nav-border)] pb-3">
            <h2 className="text-lg font-bold tracking-tight text-[var(--text-app)] flex items-center gap-2">
              <span className="w-1.5 h-4 bg-primary rounded-full"></span>
              FOLDERS
            </h2>
            <div className="flex gap-4 text-xs font-semibold uppercase tracking-wider text-[var(--text-app)]/50">
              <button 
                onClick={() => setFolderFilter('all')}
                className={`transition-colors hover:text-[var(--text-app)] relative py-1 cursor-pointer ${folderFilter === 'all' ? 'text-primary hover:text-primary font-bold' : ''}`}
              >
                All Topics
                {folderFilter === 'all' && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary rounded-full"></span>
                )}
              </button>
              <button 
                onClick={() => setFolderFilter('starred')}
                className={`transition-colors hover:text-[var(--text-app)] relative py-1 cursor-pointer ${folderFilter === 'starred' ? 'text-primary hover:text-primary font-bold' : ''}`}
              >
                Starred
                {folderFilter === 'starred' && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary rounded-full"></span>
                )}
              </button>
              <button 
                onClick={() => setFolderFilter('recent')}
                className={`transition-colors hover:text-[var(--text-app)] relative py-1 cursor-pointer ${folderFilter === 'recent' ? 'text-primary hover:text-primary font-bold' : ''}`}
              >
                Recent
                {folderFilter === 'recent' && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary rounded-full"></span>
                )}
              </button>
            </div>
          </div>

          {filteredFolders.length === 0 ? (
            <div className="text-center py-12 bg-[var(--card-bg)] border border-dashed border-[var(--nav-border)] rounded-2xl">
              <Folder size={40} className="mx-auto text-[var(--text-app)]/20 mb-3" />
              <p className="text-[var(--text-app)]/50 text-sm">No folders matched your filters.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {filteredFolders.map((folder) => {
                const styles = getFolderIconColor(folder.color);
                return (
                  <div 
                    key={folder.id}
                    onClick={() => handleFolderClick(folder)}
                    className="group relative bg-[var(--card-bg)] p-5 rounded-2xl border border-[var(--nav-border)] shadow-[var(--card-shadow)] hover:translate-y-[-4px] hover:shadow-lg hover:border-primary/20 transition-all duration-300 cursor-pointer flex flex-col justify-between min-h-[180px]"
                  >
                    {/* Top Row: Folder Icon + ID */}
                    <div className="flex justify-between items-start">
                      <div className={`p-3 rounded-xl ${styles.bg}`}>
                        <Folder className="w-6 h-6 stroke-[2]" />
                      </div>
                      <span className="text-[10px] font-bold text-[var(--text-app)]/40 tracking-wider font-mono">
                        ID: {folder.id}
                      </span>
                    </div>

                    {/* Middle: Titles */}
                    <div className="my-4">
                      <h3 className="font-bold text-base text-[var(--text-app)] group-hover:text-primary transition-colors line-clamp-1">
                        {folder.name}
                      </h3>
                      <p className="text-xs text-[var(--text-app)]/50 mt-1 font-medium">
                        {folder.documentsCount} Documents • {folder.notesCount} Notes
                      </p>
                    </div>

                    {/* Bottom: Custom Visual Decoration based on Mockup */}
                    <div className="pt-3 border-t border-[var(--nav-border)]/50 flex items-center justify-between min-h-[28px]">
                      {/* Star Button */}
                      <button 
                        onClick={(e) => handleToggleStarFolder(e, folder.id)}
                        className="text-[var(--text-app)]/30 hover:text-amber-500 transition-colors p-1 cursor-pointer"
                      >
                        <Star size={14} className={folder.starred ? "fill-amber-500 text-amber-500" : ""} />
                      </button>

                      {/* Folder specific decorations */}
                      {folder.avatars && (
                        <div className="flex -space-x-1.5 overflow-hidden">
                          {folder.avatars.map((avatar, idx) => (
                            <div key={idx} className="w-5 h-5 rounded-full bg-primary/25 border border-[var(--card-bg)] flex items-center justify-center text-[8px] font-bold text-primary">
                              {avatar}
                            </div>
                          ))}
                          <div className="w-5 h-5 rounded-full bg-[var(--text-app)]/10 border border-[var(--card-bg)] flex items-center justify-center text-[7px] font-bold text-[var(--text-app)]/60">
                            +10
                          </div>
                        </div>
                      )}

                      {folder.progress !== undefined && (
                        <div className="w-20 bg-[var(--text-app)]/10 rounded-full h-1">
                          <div className="bg-tertiary h-1 rounded-full animate-pulse" style={{ width: `${folder.progress}%` }}></div>
                        </div>
                      )}

                      {folder.dots && (
                        <div className="flex gap-1">
                          <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                          <span className="w-1.5 h-1.5 bg-tertiary rounded-full"></span>
                        </div>
                      )}

                      {folder.locked && (
                        <span className="inline-flex items-center gap-1 text-[8px] font-extrabold text-slate-500/70 tracking-wider uppercase bg-slate-400/10 px-1.5 py-0.5 rounded">
                          <Lock size={8} />
                          Locked Archive
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        /* SINGLE FOLDER DETAILED VIEW */
        <section className="bg-[var(--card-bg)] p-6 rounded-2xl border border-[var(--nav-border)] shadow-[var(--card-shadow)] animate-in fade-in zoom-in-95 duration-300">
          <div className="flex items-center justify-between border-b border-[var(--nav-border)] pb-4 mb-6">
            <div className="flex items-center gap-3">
              <div className={`p-2.5 rounded-xl ${getFolderIconColor(currentViewFolder?.color || 'orange').bg}`}>
                <FolderOpen className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold text-[var(--text-app)]">{currentViewFolder?.name}</h2>
                  <span className="text-xs font-mono bg-[var(--text-app)]/10 text-[var(--text-app)]/60 px-1.5 py-0.5 rounded">
                    {currentViewFolder?.id}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-app)]/50 mt-0.5">
                  {folderSpecificFiles.length} files available in this workspace folder
                </p>
              </div>
            </div>
            <button 
              onClick={() => setSelectedFolderId(null)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[var(--nav-border)] rounded-lg hover:bg-[var(--text-app)]/5 transition-colors cursor-pointer text-[var(--text-app)]"
            >
              <ArrowLeft size={12} />
              All Folders
            </button>
          </div>

          {folderSpecificFiles.length === 0 ? (
            <div className="text-center py-16">
              <File className="mx-auto text-[var(--text-app)]/20 w-12 h-12 mb-3" />
              <p className="text-[var(--text-app)]/50 text-sm font-medium">This folder is empty.</p>
              <p className="text-xs text-[var(--text-app)]/30 mt-1">Upload a resource to get started.</p>
              <button 
                onClick={() => {
                  setNewFileFolderId(selectedFolderId || '');
                  setIsUploadModalOpen(true);
                }}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-white rounded-lg text-xs font-semibold hover:bg-primary/95 transition-all cursor-pointer"
              >
                <Upload size={12} />
                Upload to Folder
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-xs font-semibold text-[var(--text-app)]/40 px-2 flex justify-between uppercase">
                <span>File Name</span>
                <span className="hidden sm:inline">Size & Date</span>
              </div>
              <div className="divide-y divide-[var(--nav-border)]/50">
                {folderSpecificFiles.map(file => (
                  <div key={file.id} className="py-3 px-2 flex items-center justify-between hover:bg-[var(--text-app)]/5 rounded-lg transition-colors">
                    <div className="flex items-center gap-3">
                      {getFileIcon(file.type)}
                      <div>
                        <span className="font-semibold text-sm text-[var(--text-app)] block">{file.name}</span>
                        <span className="text-[10px] text-[var(--text-app)]/40 sm:hidden">
                          {file.size} • {file.uploadedAt}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs text-[var(--text-app)]/50 hidden sm:inline font-medium">
                        {file.size} • {file.uploadedAt}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button 
                          onClick={() => handleToggleStarFile(file.id)}
                          className="p-1 text-[var(--text-app)]/30 hover:text-amber-500 transition-colors cursor-pointer"
                        >
                          <Star size={14} className={file.starred ? "fill-amber-500 text-amber-500" : ""} />
                        </button>
                        <button 
                          onClick={() => handleDeleteFile(file.id)}
                          className="p-1 text-[var(--text-app)]/30 hover:text-red-500 transition-colors cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                        <a 
                          href="#"
                          onClick={(e) => e.preventDefault()}
                          className="p-1 text-[var(--text-app)]/30 hover:text-primary transition-colors cursor-pointer"
                        >
                          <Download size={14} />
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* RECENT FILES & STORAGE OVERVIEW CONTAINER */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* RECENT FILES LIST */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between border-b border-[var(--nav-border)] pb-3">
            <h2 className="text-lg font-bold tracking-tight text-[var(--text-app)] flex items-center gap-2">
              <span className="w-1.5 h-4 bg-tertiary rounded-full"></span>
              {selectedFolderId ? 'FOLDER FILES' : 'RECENT FILES'}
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

          {filteredRecentFiles.length === 0 ? (
            <div className="text-center py-12 bg-[var(--card-bg)] border border-[var(--nav-border)] rounded-2xl">
              <File size={36} className="mx-auto text-[var(--text-app)]/20 mb-3" />
              <p className="text-[var(--text-app)]/50 text-sm">No files found.</p>
            </div>
          ) : viewMode === 'list' ? (
            /* LIST VIEW MODE */
            <div className="space-y-4">
              {filteredRecentFiles.map((file) => (
                <div 
                  key={file.id}
                  className={`bg-[var(--card-bg)] p-4 rounded-xl border border-[var(--nav-border)] ${file.leftAccentColor} shadow-[var(--card-shadow)] flex items-center justify-between hover:translate-x-1 transition-all duration-200`}
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2.5 bg-[var(--text-app)]/5 rounded-xl">
                      {getFileIcon(file.type)}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-[var(--text-app)] hover:text-primary transition-colors cursor-pointer">
                        {file.name}
                      </h4>
                      <p className="text-[10px] text-[var(--text-app)]/50 mt-0.5 font-semibold">
                        {file.folderName} • {file.size} • Uploaded {file.uploadedAt}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => handleToggleStarFile(file.id)}
                      className="p-2 text-[var(--text-app)]/30 hover:text-amber-500 rounded-lg hover:bg-[var(--text-app)]/5 transition-all cursor-pointer"
                      title={file.starred ? "Unstar File" : "Star File"}
                    >
                      <Star size={15} className={file.starred ? "fill-amber-500 text-amber-500" : ""} />
                    </button>
                    <button 
                      onClick={() => handleDeleteFile(file.id)}
                      className="p-2 text-[var(--text-app)]/30 hover:text-red-500 rounded-lg hover:bg-[var(--text-app)]/5 transition-all cursor-pointer"
                      title="Delete File"
                    >
                      <Trash2 size={15} />
                    </button>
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
                  className={`bg-[var(--card-bg)] p-4 rounded-xl border border-[var(--nav-border)] ${file.leftAccentColor} shadow-[var(--card-shadow)] flex flex-col justify-between gap-4 hover:translate-y-[-2px] hover:shadow-md transition-all duration-200`}
                >
                  <div className="flex items-start justify-between">
                    <div className="p-2.5 bg-[var(--text-app)]/5 rounded-xl">
                      {getFileIcon(file.type)}
                    </div>
                    <div className="flex items-center gap-1">
                      <button 
                        onClick={() => handleToggleStarFile(file.id)}
                        className="text-[var(--text-app)]/30 hover:text-amber-500 p-1 cursor-pointer"
                      >
                        <Star size={14} className={file.starred ? "fill-amber-500 text-amber-500" : ""} />
                      </button>
                      <button 
                        onClick={() => handleDeleteFile(file.id)}
                        className="text-[var(--text-app)]/30 hover:text-red-500 p-1 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-bold text-sm text-[var(--text-app)] line-clamp-1 hover:text-primary cursor-pointer transition-colors">
                      {file.name}
                    </h4>
                    <p className="text-[10px] text-[var(--text-app)]/40 mt-1 font-bold">
                      {file.folderName}
                    </p>
                    <div className="flex justify-between items-center mt-3 pt-2 border-t border-[var(--nav-border)]/50 text-[9px] text-[var(--text-app)]/50 font-medium">
                      <span>{file.size}</span>
                      <span>{file.uploadedAt}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* STORAGE OVERVIEW WIDGET */}
        <div className="space-y-6">
          <div className="border-b border-[var(--nav-border)] pb-3">
            <h2 className="text-lg font-bold tracking-tight text-[var(--text-app)] flex items-center gap-2">
              <span className="w-1.5 h-4 bg-amber-500 rounded-full"></span>
              STORAGE OVERVIEW
            </h2>
          </div>

          <div className="bg-[var(--card-bg)] p-6 rounded-2xl border border-[var(--nav-border)] shadow-[var(--card-shadow)] space-y-6 relative overflow-hidden">
            <div>
              <span className="text-sm font-semibold text-[var(--text-app)]/50">Used Storage</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-4xl font-extrabold text-primary">{totalUsedStorage}</span>
                <span className="text-sm font-bold text-[var(--text-app)]/50">GB / 15 GB</span>
              </div>
            </div>

            {/* Storage Progress Bar */}
            <div className="space-y-2">
              <div className="w-full bg-[var(--text-app)]/10 rounded-full h-3.5 overflow-hidden">
                <div 
                  className="bg-primary h-3.5 rounded-full transition-all duration-500 ease-out" 
                  style={{ width: `${storagePercentage}%` }}
                ></div>
              </div>
              <div className="flex justify-between text-[10px] font-bold text-[var(--text-app)]/40">
                <span>{storagePercentage}% Capacity</span>
                <span>{(15 - totalUsedStorage).toFixed(1)} GB Available</span>
              </div>
            </div>

            {/* Storage Breakdown Details */}
            <div className="space-y-3 pt-4 border-t border-[var(--nav-border)]/50">
              <div className="flex items-center justify-between text-xs font-semibold">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 bg-primary rounded-full"></span>
                  <span className="text-[var(--text-app)]/60">DOCUMENTS</span>
                </div>
                <span className="text-[var(--text-app)] font-bold">{documentsSize.toFixed(1)} GB</span>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 bg-tertiary rounded-full"></span>
                  <span className="text-[var(--text-app)]/60">NOTES</span>
                </div>
                <span className="text-[var(--text-app)] font-bold">{noteCountSize.toFixed(1)} GB</span>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 bg-slate-500 rounded-full"></span>
                  <span className="text-[var(--text-app)]/60">MEDIA</span>
                </div>
                <span className="text-[var(--text-app)] font-bold">{mediaSize.toFixed(1)} GB</span>
              </div>
            </div>

            {/* Floating decoration/icon inside card */}
            <div className="absolute right-4 bottom-4 opacity-[0.03] pointer-events-none text-[var(--text-app)]">
              <HardDrive size={100} />
            </div>
          </div>
        </div>
      </div>

      {/* CREATE FOLDER MODAL */}
      {isFolderModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[var(--card-bg)] w-full max-w-md rounded-2xl border border-[var(--nav-border)] shadow-2xl p-6 relative animate-in zoom-in-95 duration-200">
            <button 
              onClick={() => setIsFolderModalOpen(false)}
              className="absolute top-4 right-4 text-[var(--text-app)]/40 hover:text-[var(--text-app)] p-1 rounded-lg hover:bg-[var(--text-app)]/5 cursor-pointer animate-none"
            >
              <X size={18} />
            </button>
            
            <h3 className="text-lg font-bold text-[var(--text-app)] mb-4 flex items-center gap-2">
              <FolderPlus className="text-primary" size={20} />
              Create New Folder
            </h3>

            <form onSubmit={handleCreateFolderSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[var(--text-app)]/60 uppercase tracking-wider mb-1.5">
                  Folder Name
                </label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Aerodynamics, Control Logic"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--nav-border)] text-sm text-[var(--text-app)] focus:outline-none focus:border-primary/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[var(--text-app)]/60 uppercase tracking-wider mb-1.5">
                    Folder ID
                  </label>
                  <input 
                    type="text" 
                    required
                    placeholder="e.g. AE-01"
                    value={newFolderId}
                    onChange={(e) => setNewFolderId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--nav-border)] text-sm text-[var(--text-app)] focus:outline-none focus:border-primary/50 uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--text-app)]/60 uppercase tracking-wider mb-1.5">
                    Color Style
                  </label>
                  <select 
                    value={newFolderColor}
                    onChange={(e) => setNewFolderColor(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--nav-border)] text-sm text-[var(--text-app)] focus:outline-none focus:border-primary/50"
                  >
                    <option value="orange">Orange (Primary)</option>
                    <option value="teal">Teal (Tertiary)</option>
                    <option value="amber">Amber (Warm)</option>
                    <option value="slate">Slate (Neutral)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2.5 py-2">
                <input 
                  type="checkbox" 
                  id="lockFolder"
                  checked={newFolderLocked}
                  onChange={(e) => setNewFolderLocked(e.target.checked)}
                  className="rounded border-[var(--nav-border)] text-primary focus:ring-primary w-4 h-4 cursor-pointer"
                />
                <label htmlFor="lockFolder" className="text-xs font-semibold text-[var(--text-app)]/70 select-none cursor-pointer flex items-center gap-1">
                  <Lock size={12} className="text-[var(--text-app)]/50" />
                  Lock Folder (Requires authorization to open)
                </label>
              </div>

              <div className="flex gap-3 pt-4 border-t border-[var(--nav-border)]/50 justify-end">
                <button 
                  type="button"
                  onClick={() => setIsFolderModalOpen(false)}
                  className="px-4 py-2 border border-[var(--nav-border)] rounded-xl text-xs font-bold hover:bg-[var(--text-app)]/5 cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-5 py-2 bg-primary text-white rounded-xl text-xs font-bold shadow-lg shadow-primary/20 hover:shadow-primary/30 cursor-pointer"
                >
                  Create Folder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
                  File Name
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[var(--text-app)]/60 uppercase tracking-wider mb-1.5">
                    Target Folder
                  </label>
                  <select 
                    value={newFileFolderId}
                    onChange={(e) => setNewFileFolderId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--nav-border)] text-sm text-[var(--text-app)] focus:outline-none focus:border-primary/50"
                  >
                    {folders.map(f => (
                      <option key={f.id} value={f.id}>{f.name} ({f.id})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--text-app)]/60 uppercase tracking-wider mb-1.5">
                    Asset Type
                  </label>
                  <select 
                    value={newFileType}
                    onChange={(e) => setNewFileType(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--nav-border)] text-sm text-[var(--text-app)] focus:outline-none focus:border-primary/50"
                  >
                    <option value="pdf">PDF Document</option>
                    <option value="docx">Word Document</option>
                    <option value="mp4">Video/Seminar Recording</option>
                    <option value="xlsx">Spreadsheet</option>
                    <option value="other">Other Asset</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--text-app)]/60 uppercase tracking-wider mb-1.5">
                  Simulated File Size
                </label>
                <input 
                  type="text"
                  placeholder="e.g. 3.2 MB"
                  value={newFileSize}
                  onChange={(e) => setNewFileSize(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg-app)] border border-[var(--nav-border)] text-sm text-[var(--text-app)] focus:outline-none focus:border-primary/50"
                />
              </div>

              {/* Drag and Drop Mock Area */}
              <div className="border-2 border-dashed border-[var(--nav-border)] rounded-2xl p-6 flex flex-col items-center justify-center gap-2 hover:bg-[var(--text-app)]/[0.02] transition-colors cursor-pointer">
                <Upload className="w-8 h-8 text-[var(--text-app)]/30 animate-bounce" />
                <span className="text-xs font-semibold text-[var(--text-app)]/70 text-center">Drag and drop file here or click to select</span>
                <span className="text-[10px] text-[var(--text-app)]/40">Max file size: 100MB</span>
              </div>

              <div className="flex gap-3 pt-4 border-t border-[var(--nav-border)]/50 justify-end">
                <button 
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="px-4 py-2 border border-[var(--nav-border)] rounded-xl text-xs font-bold hover:bg-[var(--text-app)]/5 cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-5 py-2 bg-primary text-white rounded-xl text-xs font-bold shadow-lg shadow-primary/20 hover:shadow-primary/30 cursor-pointer"
                >
                  Upload Asset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LOCKED ARCHIVE ALERT */}
      {isLockedAlertOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[var(--card-bg)] w-full max-w-sm rounded-2xl border border-[var(--nav-border)] shadow-2xl p-6 relative text-center animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 bg-slate-500/10 text-slate-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <LockKeyhole size={24} />
            </div>
            
            <h3 className="text-base font-bold text-[var(--text-app)] mb-2">
              Locked Archive Folder
            </h3>
            
            <p className="text-xs text-[var(--text-app)]/60 leading-relaxed mb-6">
              You are trying to access a locked archive workspace (Circuits & Systems). This requires admin permissions or authentication credentials.
            </p>

            <div className="flex gap-3 justify-center">
              <button 
                onClick={() => setIsLockedAlertOpen(false)}
                className="px-4 py-2 bg-[var(--text-app)]/10 text-[var(--text-app)]/85 hover:bg-[var(--text-app)]/15 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                Close Window
              </button>
              <button 
                onClick={() => {
                  setIsLockedAlertOpen(false);
                  // Simulate unlocking folder
                  setFolders(folders.map(f => f.id === 'CS-05' ? { ...f, locked: false } : f));
                }}
                className="px-4 py-2 bg-primary text-white rounded-xl text-xs font-bold shadow-md hover:bg-primary/95 transition-all cursor-pointer"
              >
                Simulate Unlock
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Resources;
