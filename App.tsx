import React, { useState, useCallback, useEffect } from 'react';
import { HookFile, CodeSnippet } from './types';
import { INITIAL_HOOKS, MOCK_USER, INITIAL_SNIPPETS } from './constants';
import Sidebar from './components/Sidebar';
import Editor from './components/Editor';
import InfoPanel from './components/InfoPanel';
import SnippetModal from './components/SnippetModal';
import CommitModal from './components/CommitModal';
import { Save, Play, RotateCcw, Bug, FileText, ArrowLeft, Zap, Pencil, CheckCircle2 } from 'lucide-react';
import { analyzeCodeHook, generateDocumentation } from './services/geminiService';

const App: React.FC = () => {
  const [hooks, setHooks] = useState<HookFile[]>(INITIAL_HOOKS);
  const [selectedHookId, setSelectedHookId] = useState<string | null>(INITIAL_HOOKS.length > 0 ? INITIAL_HOOKS[0].id : null);
  const [unsavedChanges, setUnsavedChanges] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{message: string, type: 'success' | 'info'} | null>(null);
  
  // Snippets State
  const [snippets, setSnippets] = useState<CodeSnippet[]>(INITIAL_SNIPPETS);
  const [isSnippetModalOpen, setIsSnippetModalOpen] = useState(false);

  // Commit Modal State (for Save and Deploy)
  const [commitModal, setCommitModal] = useState<{
      isOpen: boolean;
      mode: 'save' | 'deploy';
      initialNote?: string;
  }>({ isOpen: false, mode: 'save' });

  // Preview State (History)
  const [previewVersion, setPreviewVersion] = useState<{version: number, content: string, date: string} | null>(null);

  // AI State
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<string | null>(null);

  const selectedHook = hooks.find(h => h.id === selectedHookId);

  // Auto-hide toast
  useEffect(() => {
    if (toast) {
        const timer = setTimeout(() => setToast(null), 3000);
        return () => clearTimeout(timer);
    }
  }, [toast]);

  const showToast = (message: string, type: 'success' | 'info' = 'success') => {
      setToast({ message, type });
  };

  const handleSelectHook = (id: string) => {
    setSelectedHookId(id);
    setPreviewVersion(null);
    setAiResult(null);
  };

  const handleContentChange = useCallback((newContent: string) => {
    if (!selectedHook) return;
    setUnsavedChanges(prev => ({
      ...prev,
      [selectedHook.id]: newContent
    }));
  }, [selectedHook]);

  const openCommitModal = (mode: 'save' | 'deploy', initialNote = '') => {
      if (selectedHook) {
          setCommitModal({ isOpen: true, mode, initialNote });
      }
  };

  const handleConfirmCommit = (note: string) => {
    if (!selectedHook) return;
    
    const mode = commitModal.mode;
    const contentToCommit = unsavedChanges[selectedHook.id] || selectedHook.content;

    setHooks(prev => prev.map(h => {
      if (h.id === selectedHook.id) {
        const updatedHook = {
            ...h,
            content: contentToCommit,
            updated: new Date().toISOString(),
            note: note 
        };

        if (mode === 'deploy') {
            updatedHook.version = h.version + 1;
            updatedHook.is_deployed = true;
            updatedHook.deployed_by = MOCK_USER;
        } else {
            updatedHook.is_deployed = false; 
        }
        
        return updatedHook;
      }
      return h;
    }));

     setUnsavedChanges(prev => {
        const next = { ...prev };
        delete next[selectedHook.id];
        return next;
    });

    showToast(mode === 'deploy' ? 'Deployment Successful!' : 'Changes Saved!');
  };

  const handleDeployAll = () => {
    if (!window.confirm("Are you sure you want to deploy ALL pending changes?")) {
        return;
    }

    setHooks(prev => prev.map(h => {
        const hasUnsaved = unsavedChanges[h.id];
        if (!h.is_deployed || hasUnsaved) {
            return {
                ...h,
                content: hasUnsaved || h.content,
                version: h.version + 1,
                is_deployed: true,
                deployed_by: MOCK_USER,
                updated: new Date().toISOString(),
                note: "Batch deployment"
            };
        }
        return h;
    }));
    setUnsavedChanges({});
    showToast('All hooks deployed successfully!');
  };

  const handleRollback = () => {
    if (!selectedHook || !previewVersion) return;

    if (window.confirm(`Are you sure you want to rollback to v${previewVersion.version}?`)) {
        const contentToRestore = previewVersion.content;
        const note = `Rollback to v${previewVersion.version}`;
        
        // 1. Force update unsaved changes to the old version content
        setUnsavedChanges(prev => ({
            ...prev,
            [selectedHook.id]: contentToRestore
        }));
        
        // 2. Exit preview mode immediately
        setPreviewVersion(null);

        // 3. Open Deploy Modal (Timeout ensures state update propagates)
        setTimeout(() => {
             openCommitModal('deploy', note);
        }, 10);
    }
  };

  const handleRestoreDraft = () => {
    if (!selectedHook || !previewVersion) return;
    
    const performRestore = () => {
        // 1. Restore content to draft
        setUnsavedChanges(prev => ({
            ...prev,
            [selectedHook.id]: previewVersion.content
        }));
        
        const v = previewVersion.version;
        // 2. Exit preview
        setPreviewVersion(null);
        
        showToast(`Restored content from v${v} to editor.`);
    };

    if (unsavedChanges[selectedHook.id]) {
        if (window.confirm("You have unsaved changes. Overwrite them with this version?")) {
            performRestore();
        }
    } else {
        performRestore();
    }
  };

  const handleRename = (id: string, newName: string) => {
      setHooks(prev => prev.map(h => h.id === id ? { ...h, filename: newName } : h));
  };

  const handleDelete = (id: string) => {
      if (window.confirm('Are you sure you want to delete this file?')) {
        const newHooks = hooks.filter(h => h.id !== id);
        setHooks(newHooks);
        if (selectedHookId === id) {
            setSelectedHookId(newHooks.length > 0 ? newHooks[0].id : null);
            setPreviewVersion(null);
        }
        setUnsavedChanges(prev => {
            const next = { ...prev };
            delete next[id];
            return next;
        });
        showToast('File deleted.');
      }
  };

  const handleRunAI = async (type: 'analyze' | 'docs') => {
    if (!selectedHook) return;
    setIsAiLoading(true);
    setAiResult(null);
    
    const currentContent = unsavedChanges[selectedHook.id] || selectedHook.content;

    let result = '';
    if (type === 'analyze') {
        result = await analyzeCodeHook(currentContent, selectedHook.filename);
    } else {
        const docBlock = await generateDocumentation(currentContent);
        if (docBlock) {
             const newContent = docBlock + '\n' + currentContent;
             handleContentChange(newContent);
             result = "Documentation added to editor.";
        } else {
             result = "Failed to generate docs.";
        }
    }

    setAiResult(result);
    setIsAiLoading(false);
  };

  const handleNewFile = () => {
      const newId = `hk_${Math.random().toString(36).substr(2, 6)}`;
      const newHook: HookFile = {
          id: newId,
          project_id: 'my-shop',
          filename: 'untitled.js',
          version: 1,
          content: '// New hook logic here\n',
          is_deployed: false,
          deployed_by: null,
          note: 'Initial create',
          created: new Date().toISOString(),
          updated: new Date().toISOString()
      };
      setHooks([...hooks, newHook]);
      setSelectedHookId(newId);
      showToast('New file created.');
  };

  const handleAddSnippet = (snippet: CodeSnippet) => {
      setSnippets([...snippets, snippet]);
      showToast('Snippet added.');
  };

  const handleDeleteSnippet = (id: string) => {
      setSnippets(snippets.filter(s => s.id !== id));
  };

  if (!selectedHook) {
      return (
        <div className="flex h-screen w-screen bg-editor-bg text-gray-300 font-sans overflow-hidden">
            <Sidebar 
                files={hooks} 
                selectedId={selectedHookId} 
                onSelect={handleSelectHook} 
                onNewFile={handleNewFile}
                onRename={handleRename}
                onDelete={handleDelete}
                onDeployAll={handleDeployAll}
            />
            <div className="flex-1 flex flex-col items-center justify-center text-gray-500">
                <p className="mb-4">No file selected.</p>
                <button onClick={handleNewFile} className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-500">Create New Hook</button>
            </div>
        </div>
      );
  }

  const displayedContent = previewVersion 
    ? previewVersion.content 
    : (unsavedChanges[selectedHook.id] !== undefined ? unsavedChanges[selectedHook.id] : selectedHook.content);

  const hasChanges = unsavedChanges[selectedHook.id] !== undefined;
  const isReadOnly = !!previewVersion;

  return (
    <div className="flex h-screen w-screen bg-editor-bg text-gray-300 font-sans overflow-hidden">
      <Sidebar 
        files={hooks} 
        selectedId={selectedHookId} 
        onSelect={handleSelectHook} 
        onNewFile={handleNewFile}
        onRename={handleRename}
        onDelete={handleDelete}
        onDeployAll={handleDeployAll}
      />
      
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <div className="h-14 border-b border-gray-700 bg-editor-bg flex items-center justify-between px-4">
            <div className="flex items-center gap-3 overflow-hidden">
                <span className="text-gray-500 text-sm">my-shop / hooks /</span>
                <span className="text-white font-medium truncate">{selectedHook.filename}</span>
                <span className="text-xs font-mono text-gray-400 bg-gray-800/50 px-2 py-0.5 rounded border border-gray-700/50">v{selectedHook.version}</span>
                {hasChanges && !isReadOnly && <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" title="Unsaved Changes"></span>}
            </div>

            <div className="flex items-center gap-2">
                {isReadOnly ? (
                    <div className="flex items-center gap-2">
                        <button 
                            onClick={() => setPreviewVersion(null)}
                            className="flex items-center gap-2 px-3 py-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded text-xs font-medium transition-colors"
                        >
                            <ArrowLeft className="h-3 w-3" />
                            Exit
                        </button>
                        <div className="h-4 w-px bg-gray-700 mx-1"></div>
                        <button 
                            onClick={handleRestoreDraft}
                            className="flex items-center gap-2 px-3 py-1.5 bg-blue-600/20 text-blue-200 border border-blue-500/30 rounded text-xs font-medium hover:bg-blue-600 hover:text-white transition-all"
                            title="Restore this version to editor to make changes"
                        >
                            <Pencil className="h-3 w-3" />
                            Restore & Edit
                        </button>
                        <button 
                            onClick={handleRollback}
                            className="flex items-center gap-2 px-3 py-1.5 bg-orange-600/20 text-orange-200 border border-orange-500/30 rounded text-xs font-medium hover:bg-orange-600 hover:text-white transition-all"
                            title="Immediately deploy this version"
                        >
                            <RotateCcw className="h-3 w-3" />
                            Rollback & Deploy
                        </button>
                    </div>
                ) : (
                    <>
                        <button
                            onClick={() => setIsSnippetModalOpen(true)}
                            className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-yellow-500 hover:bg-yellow-900/30 rounded transition-colors mr-2"
                            title="Manage Snippets"
                        >
                            <Zap className="h-3 w-3" />
                            Snippets
                        </button>

                        <div className="flex items-center mr-4 bg-gray-800 rounded-md p-0.5">
                            <button 
                                onClick={() => handleRunAI('analyze')}
                                disabled={isAiLoading}
                                className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-purple-300 hover:bg-purple-900/30 rounded transition-colors disabled:opacity-50"
                                title="Ask Gemini to review code"
                            >
                                <Bug className="h-3 w-3" />
                                Review
                            </button>
                            <div className="w-px h-4 bg-gray-700 mx-1"></div>
                            <button 
                                onClick={() => handleRunAI('docs')}
                                disabled={isAiLoading}
                                className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-purple-300 hover:bg-purple-900/30 rounded transition-colors disabled:opacity-50"
                                title="Generate JSDocs"
                            >
                                <FileText className="h-3 w-3" />
                                Add Docs
                            </button>
                        </div>

                        <button 
                            onClick={() => {
                                setUnsavedChanges(prev => {
                                    const n = {...prev};
                                    delete n[selectedHookId];
                                    return n;
                                })
                            }}
                            disabled={!hasChanges}
                            className="p-2 text-gray-400 hover:text-white disabled:opacity-30 transition-colors"
                            title="Revert Changes"
                        >
                            <RotateCcw className="h-4 w-4" />
                        </button>
                        
                        <button 
                            onClick={() => openCommitModal('save')}
                            disabled={!hasChanges}
                            className={`
                                flex items-center gap-2 px-4 py-1.5 rounded text-sm font-medium transition-colors
                                ${hasChanges 
                                    ? 'bg-blue-600 text-white hover:bg-blue-500' 
                                    : 'bg-gray-800 text-gray-500 cursor-not-allowed'}
                            `}
                        >
                            <Save className="h-4 w-4" />
                            Save
                        </button>

                        <button 
                            onClick={() => openCommitModal('deploy')}
                            className="flex items-center gap-2 px-4 py-1.5 bg-green-700 text-white rounded text-sm font-medium hover:bg-green-600 transition-colors ml-2"
                        >
                            <Play className="h-4 w-4" />
                            Deploy
                        </button>
                    </>
                )}
            </div>
        </div>

        <div className="flex-1 overflow-hidden relative">
            <Editor 
                key={`${selectedHook.id}-${isReadOnly ? 'read' : 'edit'}`}
                file={selectedHook} 
                content={displayedContent}
                onChange={handleContentChange} 
                readOnly={isReadOnly}
                snippets={snippets}
                bannerMessage={isReadOnly ? (
                    <span>
                        You are viewing a historical snapshot of <strong>Version {previewVersion?.version}</strong> ({new Date(previewVersion?.date || '').toLocaleDateString()}). 
                        <span className="opacity-75 italic ml-1">Read-only mode.</span>
                    </span>
                ) : null}
            />
            
            {/* Toast Notification */}
            {toast && (
                <div className="absolute bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 fade-in duration-300">
                    <div className="bg-gray-800 border border-gray-700 text-white px-4 py-3 rounded shadow-2xl flex items-center gap-3">
                        <CheckCircle2 className={`h-5 w-5 ${toast.type === 'success' ? 'text-green-500' : 'text-blue-500'}`} />
                        <span className="text-sm font-medium">{toast.message}</span>
                    </div>
                </div>
            )}
        </div>
      </div>

      <InfoPanel 
        file={selectedHook}
        aiAnalysis={aiResult}
        loadingAI={isAiLoading}
        onCloseAnalysis={() => setAiResult(null)}
        onPreviewVersion={(v, c, d) => setPreviewVersion({version: v, content: c, date: d})}
        currentPreviewVersion={previewVersion?.version || null}
      />

      <SnippetModal 
        isOpen={isSnippetModalOpen}
        onClose={() => setIsSnippetModalOpen(false)}
        snippets={snippets}
        onAdd={handleAddSnippet}
        onDelete={handleDeleteSnippet}
      />

      <CommitModal 
        isOpen={commitModal.isOpen}
        mode={commitModal.mode}
        onClose={() => setCommitModal(prev => ({ ...prev, isOpen: false }))}
        onConfirm={handleConfirmCommit}
        filename={selectedHook.filename}
        version={selectedHook.version}
        initialNote={commitModal.initialNote}
      />
    </div>
  );
};

export default App;