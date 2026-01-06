import React, { useState, useRef, useEffect } from 'react';
import { HookFile } from '../types';
import { FileCode, FileJson, Search, Plus, AlertCircle, CheckCircle2, Pencil, Trash2, Rocket, X, Check } from 'lucide-react';

interface SidebarProps {
  files: HookFile[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onNewFile: () => void;
  onRename: (id: string, newName: string) => void;
  onDelete: (id: string) => void;
  onDeployAll: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  files, 
  selectedId, 
  onSelect, 
  onNewFile,
  onRename,
  onDelete,
  onDeployAll
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const editInputRef = useRef<HTMLInputElement>(null);

  const filteredFiles = files.filter(f => 
    f.filename.toLowerCase().includes(searchTerm.toLowerCase()) ||
    f.note.toLowerCase().includes(searchTerm.toLowerCase())
  );

  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
    }
  }, [editingId]);

  const handleStartRename = (e: React.MouseEvent, file: HookFile) => {
    e.stopPropagation();
    setEditingId(file.id);
    setEditName(file.filename);
  };

  const handleSaveRename = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (editingId && editName.trim()) {
      onRename(editingId, editName.trim());
      setEditingId(null);
    }
  };

  const handleCancelRename = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(null);
  };

  const handleDeleteClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this file?')) {
      onDelete(id);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSaveRename();
    if (e.key === 'Escape') setEditingId(null);
  };

  const draftCount = files.filter(f => !f.is_deployed).length;

  return (
    <div className="w-64 bg-editor-sidebar border-r border-gray-700 flex flex-col h-full select-none">
      <div className="p-4 border-b border-gray-700">
        <h2 className="text-sm font-bold text-gray-300 mb-3 uppercase tracking-wider">Project: My-Shop</h2>
        <div className="relative">
          <Search className="absolute left-2 top-2 h-4 w-4 text-gray-500" />
          <input
            type="text"
            placeholder="Search files..."
            className="w-full bg-gray-800 text-sm text-gray-300 pl-8 pr-2 py-1.5 rounded border border-gray-700 focus:outline-none focus:border-blue-500 transition-colors"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-2">
        <div className="px-3 mb-2 text-xs font-semibold text-gray-500 flex justify-between items-center">
          <span>HOOKS</span>
          <button onClick={onNewFile} className="hover:text-white transition-colors p-1 rounded hover:bg-gray-700">
            <Plus className="h-4 w-4" />
          </button>
        </div>
        
        {filteredFiles.map(file => {
          const isSelected = selectedId === file.id;
          const isEditing = editingId === file.id;

          return (
            <div
              key={file.id}
              onClick={() => !isEditing && onSelect(file.id)}
              className={`
                group relative flex items-center px-4 py-2.5 cursor-pointer transition-all duration-200 border-l-[3px]
                ${isSelected 
                    ? 'border-blue-500 bg-white/5 text-white' 
                    : 'border-transparent text-gray-400 hover:text-gray-200 hover:bg-white/[0.02]'}
              `}
            >
              {file.filename.endsWith('.json') ? (
                <FileJson className={`h-4 w-4 mr-3 shrink-0 transition-colors ${isSelected ? 'text-yellow-400' : 'text-gray-500 group-hover:text-yellow-400/70'}`} />
              ) : (
                <FileCode className={`h-4 w-4 mr-3 shrink-0 transition-colors ${file.is_deployed 
                    ? (isSelected ? 'text-green-400' : 'text-green-600 group-hover:text-green-500') 
                    : (isSelected ? 'text-orange-400' : 'text-gray-500 group-hover:text-orange-400')}`} 
                />
              )}
              
              <div className="flex-1 min-w-0">
                {isEditing ? (
                  <div className="flex items-center gap-1 mr-2">
                    <input
                      ref={editInputRef}
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={handleKeyDown}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full bg-black/50 text-white text-xs px-2 py-1 rounded border border-blue-500/50 focus:outline-none focus:border-blue-500 placeholder-gray-600"
                      placeholder="Filename..."
                    />
                  </div>
                ) : (
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center w-full">
                        <span className={`text-[13px] font-medium truncate flex-1 ${isSelected ? 'text-gray-100' : 'text-gray-400 group-hover:text-gray-300'}`}>
                            {file.filename}
                        </span>
                        {file.version > 1 && (
                             <span className={`text-[10px] ml-2 px-1.5 rounded-full font-mono ${isSelected ? 'bg-blue-500/20 text-blue-300' : 'bg-gray-800 text-gray-600'}`}>
                                v{file.version}
                            </span>
                        )}
                    </div>
                  </div>
                )}
              </div>

              {!isEditing && (
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-editor-sidebar pl-2 shadow-[-10px_0_10px_-5px_rgba(0,0,0,0.5)]">
                   <button 
                      onClick={(e) => handleStartRename(e, file)}
                      className="p-1.5 text-gray-500 hover:text-white hover:bg-white/10 rounded transition-colors"
                      title="Rename"
                   >
                     <Pencil className="h-3.5 w-3.5" />
                   </button>
                   <button 
                      onClick={(e) => handleDeleteClick(e, file.id)}
                      className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-white/10 rounded transition-colors"
                      title="Delete"
                   >
                     <Trash2 className="h-3.5 w-3.5" />
                   </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="p-3 border-t border-gray-700">
         <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
             <span>{files.length} files</span>
             <span>{files.filter(f => f.is_deployed).length} deployed</span>
         </div>
         
         <button 
            onClick={onDeployAll}
            disabled={draftCount === 0}
            className={`
                w-full flex items-center justify-center gap-2 py-2 rounded text-xs font-bold uppercase tracking-wide transition-all
                ${draftCount > 0 
                    ? 'bg-blue-600 text-white hover:bg-blue-500 shadow-lg shadow-blue-900/20' 
                    : 'bg-gray-800 text-gray-600 cursor-not-allowed'}
            `}
         >
            <Rocket className="h-3 w-3" />
            Deploy All ({draftCount})
         </button>
      </div>
    </div>
  );
};

export default Sidebar;