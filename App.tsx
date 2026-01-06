import React, { useState, useCallback, useEffect } from 'react';
import { HookFile } from './types';
import { MOCK_USER } from './constants';
import Sidebar from './components/Sidebar';
import Editor from './components/Editor';
import InfoPanel from './components/InfoPanel';
import LogPanel, { LogEntry } from './components/LogPanel'; 
import CommitModal from './components/CommitModal';
import { Save, Rocket, RotateCcw, Bug, FileText, ArrowLeft, Terminal, CheckCircle2, Pencil, PlayCircle, Loader2 } from 'lucide-react'; 
import { analyzeCodeHook, generateDocumentation } from './services/geminiService';
import { executeHookCode } from './services/hookRunner';
import { mockApi } from './services/mockApiService';

const App: React.FC = () => {
  const [hooks, setHooks] = useState<HookFile[]>([]);
  const [selectedHookId, setSelectedHookId] = useState<string | null>(null);
  const [unsavedChanges, setUnsavedChanges] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{message: string, type: 'success' | 'info' | 'error'} | null>(null);
  
  // Loading States
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Log Panel State
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isLogOpen, setIsLogOpen] = useState(false);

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

  // Helper to add logs
  const addLog = useCallback((message: string, level: LogEntry['level'] = 'info') => {
      setLogs(prev => [...prev, { 
          id: Math.random().toString(36).substr(2, 9), 
          timestamp: new Date(), 
          level, 
          message 
      }]);
  }, []);

  // Initial Data Load
  useEffect(() => {
      addLog('Connecting to HookMaster API...', 'info');
      mockApi.getHooks()
        .then(data => {
            setHooks(data);
            if (data.length > 0) setSelectedHookId(data[0].id);
            setIsLoading(false);
            addLog(`Loaded ${data.length} hooks from backend.`, 'success');
        })
        .catch(err => {
            console.error(err);
            setToast({ message: "Failed to load hooks", type: 'error' });
            addLog("Failed to load data from API.", 'error');
            setIsLoading(false);
        });
  }, [addLog]);

  // Auto-hide toast
  useEffect(() => {
    if (toast) {
        const timer = setTimeout(() => setToast(null), 3000);
        return () => clearTimeout(timer);
    }
  }, [toast]);

  // Suppress Monaco 'manual cancellation' errors in console
  useEffect(() => {
    const handler = (event: PromiseRejectionEvent) => {
        if (event.reason?.type === 'cancelation' || event.reason?.message?.includes('canceled')) {
            event.preventDefault();
        }
    };
    window.addEventListener('unhandledrejection', handler);
    return () => window.removeEventListener('unhandledrejection', handler);
  }, []);

  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
      setToast({ message, type });
  };

  const handleSelectHook = (id: string) => {
    setSelectedHookId(id);
    setPreviewVersion(null);
    if(id !== selectedHookId) setAiResult(null); 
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

  const handleConfirmCommit = async (note: string) => {
    if (!selectedHook) return;
    
    setIsSaving(true);
    const mode = commitModal.mode;
    const contentToCommit = unsavedChanges[selectedHook.id] || selectedHook.content;

    try {
        let updatedHook: HookFile;

        if (mode === 'save') {
             updatedHook = await mockApi.updateHook(selectedHook.id, {
                 content: contentToCommit,
                 note: note
             });
             addLog(`Saved changes to ${selectedHook.filename}`, 'success');
        } else {
             // Save first if needed
             if (unsavedChanges[selectedHook.id]) {
                 await mockApi.updateHook(selectedHook.id, { content: contentToCommit });
             }
             updatedHook = await mockApi.deployHook(selectedHook.id, note);
             addLog(`Deployed ${selectedHook.filename} v${updatedHook.version}`, 'success');
        }

        // Update local state
        setHooks(prev => prev.map(h => h.id === selectedHook.id ? updatedHook : h));
        
        // Clear unsaved changes
        setUnsavedChanges(prev => {
            const next = { ...prev };
            delete next[selectedHook.id];
            return next;
        });

        const msg = mode === 'deploy' ? `Deployed v${updatedHook.version} successfully.` : 'Changes saved successfully.';
        showToast(msg, 'success');

    } catch (err: any) {
        showToast(err.message || "Operation failed", 'error');
        addLog(`Error: ${err.message}`, 'error');
    } finally {
        setIsSaving(false);
    }
  };

  const handleDeployAll = async () => {
    if (!window.confirm("Are you sure you want to deploy ALL pending changes?")) {
        return;
    }

    setIsSaving(true);
    addLog("Starting batch deployment...", 'info');

    try {
        const hooksToDeploy = hooks.filter(h => !h.is_deployed || unsavedChanges[h.id]);
        
        for (const hook of hooksToDeploy) {
            const content = unsavedChanges[hook.id] || hook.content;
            if (unsavedChanges[hook.id]) {
                await mockApi.updateHook(hook.id, { content });
            }
            await mockApi.deployHook(hook.id, "Batch deployment");
            addLog(`Deployed ${hook.filename}`, 'success');
        }

        // Refresh all
        const allHooks = await mockApi.getHooks();
        setHooks(allHooks);
        setUnsavedChanges({});
        
        showToast('All hooks deployed successfully!');
        addLog('Batch deployment completed.', 'success');
    } catch (err: any) {
        addLog(`Batch deploy failed: ${err.message}`, 'error');
        showToast("Batch deploy failed", 'error');
    } finally {
        setIsSaving(false);
    }
  };

  const handleRollback = async () => {
    if (!selectedHook || !previewVersion) return;

    if (window.confirm(`Are you sure you want to rollback to v${previewVersion.version}?`)) {
        setIsSaving(true);
        const contentToRestore = previewVersion.content;
        const note = `Rollback to v${previewVersion.version}`;
        
        try {
            addLog(`Rolling back to v${previewVersion.version}...`, 'warning');
            
            // 1. Update content
            await mockApi.updateHook(selectedHook.id, { content: contentToRestore });
            
            // 2. Deploy
            const newHook = await mockApi.deployHook(selectedHook.id, note);
            
            // 3. Update UI
            setHooks(prev => prev.map(h => h.id === selectedHook.id ? newHook : h));
            setPreviewVersion(null);
            setUnsavedChanges(prev => {
                const next = { ...prev };
                delete next[selectedHook.id];
                return next;
            });
            
            addLog("Rollback complete.", 'success');
            showToast("Rollback successful.");

        } catch (err: any) {
            addLog(`Rollback failed: ${err.message}`, 'error');
            showToast("Rollback failed", 'error');
        } finally {
            setIsSaving(false);
        }
    }
  };

  const handleRestoreDraft = () => {
    if (!selectedHook || !previewVersion) return;
    
    const performRestore = () => {
        setUnsavedChanges(prev => ({
            ...prev,
            [selectedHook.id]: previewVersion.content
        }));
        
        const v = previewVersion.version;
        setPreviewVersion(null);
        showToast(`Restored content from v${v} to editor.`);
        addLog(`Content restored from snapshot v${v}.`, 'info');
    };

    if (unsavedChanges[selectedHook.id]) {
        if (window.confirm("You have unsaved changes. Overwrite them with this version?")) {
            performRestore();
        }
    } else {
        performRestore();
    }
  };

  const handleRename = async (id: string, newName: string) => {
      try {
          const updated = await mockApi.updateHook(id, { filename: newName });
          setHooks(prev => prev.map(h => h.id === id ? updated : h));
          addLog(`File renamed to ${newName}`, 'info');
      } catch (err: any) {
          showToast(err.message, 'error');
          addLog(`Rename failed: ${err.message}`, 'error');
      }
  };

  const handleDelete = async (id: string) => {
      if (window.confirm('Are you sure you want to delete this file?')) {
        try {
            await mockApi.deleteHook(id);
            
            setHooks(prev => prev.filter(h => h.id !== id));
            if (selectedHookId === id) {
                const remaining = hooks.filter(h => h.id !== id);
                setSelectedHookId(remaining.length > 0 ? remaining[0].id : null);
                setPreviewVersion(null);
            }
            setUnsavedChanges(prev => {
                const next = { ...prev };
                delete next[id];
                return next;
            });

            showToast('File deleted.');
            addLog(`File deleted (ID: ${id})`, 'warning');
        } catch (err: any) {
            showToast(err.message, 'error');
            addLog(`Delete failed: ${err.message}`, 'error');
        }
      }
  };

  const handleSimulateRun = () => {
    if (!selectedHook) return;
    
    // 1. Open Log Panel
    setIsLogOpen(true);
    setLogs([]); // Clear previous logs

    const currentContent = unsavedChanges[selectedHook.id] || selectedHook.content;

    // 2. Execute via Mock Runner
    executeHookCode(currentContent, {
        log: (msg, level) => addLog(msg, level || 'info')
    });
  };

  const handleRunAI = async (type: 'analyze' | 'docs') => {
    if (!selectedHook) return;
    setIsAiLoading(true);
    setAiResult(null);
    addLog(`Running AI ${type === 'analyze' ? 'analysis' : 'documentation generation'}...`, 'info');
    
    const currentContent = unsavedChanges[selectedHook.id] || selectedHook.content;

    let result = '';
    if (type === 'analyze') {
        result = await analyzeCodeHook(currentContent, selectedHook.filename);
        if (result.startsWith('Error')) {
             addLog(result, 'error');
        } else {
             addLog('AI Analysis completed.', 'success');
        }
    } else {
        const docBlock = await generateDocumentation(currentContent);
        if (docBlock) {
             const newContent = docBlock + '\n' + currentContent;
             handleContentChange(newContent);
             result = "Documentation added to editor.";
             addLog('JSDoc generated and applied to code.', 'success');
        } else {
             result = "Failed to generate docs.";
             addLog('Failed to generate JSDoc.', 'error');
        }
    }

    setAiResult(result);
    setIsAiLoading(false);
  };

  const handleNewFile = async () => {
      const name = `untitled_${Math.floor(Math.random()*1000)}.js`;
      try {
          const newHook = await mockApi.createHook(name, '// New hook logic here\n');
          setHooks(prev => [...prev, newHook]);
          setSelectedHookId(newHook.id);
          showToast('New file created.');
          addLog(`New file created: ${name}`, 'info');
      } catch (err: any) {
         showToast(err.message, 'error');
         addLog(`Create failed: ${err.message}`, 'error');
      }
  };

  if (isLoading) {
      return (
          <div className="h-screen w-screen bg-editor-bg text-gray-300 flex items-center justify-center flex-col gap-4">
              <Loader2 className="h-10 w-10 animate-spin text-blue-500" />
              <p className="font-mono text-sm animate-pulse">Initializing HookMaster Environment...</p>
          </div>
      );
  }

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
    <div className="flex h-screen w-screen bg-editor-bg text-gray-300 font-sans overflow-hidden selection:bg-blue-500/30">
      <Sidebar 
        files={hooks} 
        selectedId={selectedHookId} 
        onSelect={handleSelectHook} 
        onNewFile={handleNewFile}
        onRename={handleRename}
        onDelete={handleDelete}
        onDeployAll={handleDeployAll}
      />
      
      <div className="flex-1 flex flex-col min-w-0 bg-editor-bg border-l border-r border-soft z-10 shadow-2xl">
        {/* Top Bar */}
        <div className="h-14 border-b border-soft bg-editor-bg/80 backdrop-blur-md flex items-center justify-between px-5 z-20 sticky top-0">
            <div className="flex items-center gap-3 overflow-hidden">
                <span className="text-gray-500 text-sm font-medium">my-shop / hooks /</span>
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400 font-bold truncate tracking-tight">{selectedHook.filename}</span>
                <span className="text-[10px] font-mono text-gray-400 bg-gray-800/50 px-2 py-0.5 rounded-full border border-gray-700/50 uppercase tracking-widest">v{selectedHook.version}</span>
                {hasChanges && !isReadOnly && <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.6)]" title="Unsaved Changes"></span>}
                {isSaving && <Loader2 className="h-3 w-3 animate-spin text-gray-500 ml-2" />}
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
                        <div className="flex items-center mr-2 bg-gray-800 rounded-md p-0.5">
                            <button 
                                onClick={handleSimulateRun}
                                className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-green-400 hover:bg-green-900/30 rounded transition-colors mr-1"
                                title="Simulate / Run Dry Check"
                            >
                                <PlayCircle className="h-3.5 w-3.5" />
                                Run
                            </button>
                            <div className="w-px h-4 bg-gray-700 mx-1"></div>
                            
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
                            onClick={() => setIsLogOpen(!isLogOpen)}
                            className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded transition-colors mr-2 ${isLogOpen ? 'bg-gray-700 text-white' : 'text-gray-400 hover:bg-gray-800'}`}
                            title="Toggle Log Panel"
                        >
                            <Terminal className="h-3 w-3" />
                        </button>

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
                            disabled={!hasChanges || isSaving}
                            className={`
                                flex items-center gap-2 px-4 py-1.5 rounded text-sm font-medium transition-colors
                                ${hasChanges && !isSaving
                                    ? 'bg-blue-600 text-white hover:bg-blue-500' 
                                    : 'bg-gray-800 text-gray-500 cursor-not-allowed'}
                            `}
                        >
                            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                            Save
                        </button>

                        <button 
                            onClick={() => openCommitModal('deploy')}
                            disabled={isSaving}
                            className="flex items-center gap-2 px-4 py-1.5 bg-green-700 text-white rounded text-sm font-medium hover:bg-green-600 transition-colors ml-2 disabled:opacity-50"
                        >
                            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
                            Deploy
                        </button>
                    </>
                )}
            </div>
        </div>

        <div className="flex-1 overflow-hidden relative flex flex-col">
            <div className="flex-1 overflow-hidden relative">
                <Editor 
                    key={`${selectedHook.id}-${isReadOnly ? 'read' : 'edit'}`}
                    file={selectedHook} 
                    content={displayedContent}
                    onChange={handleContentChange} 
                    readOnly={isReadOnly}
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
                        <div className={`
                            border px-4 py-3 rounded shadow-2xl flex items-center gap-3
                            ${toast.type === 'error' ? 'bg-red-900/90 border-red-700 text-white' : 'bg-gray-800 border-gray-700 text-white'}
                        `}>
                            {toast.type === 'error' ? <Bug className="h-5 w-5 text-red-400" /> : <CheckCircle2 className={`h-5 w-5 ${toast.type === 'success' ? 'text-green-500' : 'text-blue-500'}`} />}
                            <span className="text-sm font-medium">{toast.message}</span>
                        </div>
                    </div>
                )}
            </div>

            {/* Log Panel */}
            <LogPanel 
                logs={logs}
                isOpen={isLogOpen}
                onToggle={() => setIsLogOpen(!isLogOpen)}
                onClear={() => setLogs([])}
            />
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