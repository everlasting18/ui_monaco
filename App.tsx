import React, { useState, useCallback, useEffect } from 'react';
import { HookFile } from './types';
import { MOCK_USER } from './constants';
import Sidebar from './components/Sidebar';
import Editor from './components/Editor';
import InfoPanel from './components/InfoPanel';
import LogPanel, { LogEntry } from './components/LogPanel'; 
// import CommitModal from './components/CommitModal'; // Removed usage
import { Save, Rocket, RotateCcw, Bug, FileText, ArrowLeft, Terminal, CheckCircle2, Pencil, PlayCircle, Loader2 } from 'lucide-react'; 
import { analyzeCodeHook, generateDocumentation } from './services/geminiService';
import { executeHookCode } from './services/hookRunner';
import { apiService as mockApi } from './services/apiService';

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

  // Commit Modal State (simplified)
  const [isDeploying, setIsDeploying] = useState(false);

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

  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
      setToast({ message, type });
  };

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

  // Suppress Monaco errors
  useEffect(() => {
    const handler = (event: PromiseRejectionEvent) => {
        if (event.reason?.type === 'cancelation' || event.reason?.message?.includes('canceled')) {
            event.preventDefault();
        }
    };
    window.addEventListener('unhandledrejection', handler);
    return () => window.removeEventListener('unhandledrejection', handler);
  }, []);

  const handleSelectHook = (id: string) => {
    setSelectedHookId(id);
    if(id !== selectedHookId) setAiResult(null); 
  };

  const handleContentChange = useCallback((newContent: string) => {
    if (!selectedHook) return;
    setUnsavedChanges(prev => ({
      ...prev,
      [selectedHook.id]: newContent
    }));
  }, [selectedHook]);

  const handleSave = async () => {
    if (!selectedHook) return;
    
    setIsSaving(true);
    const contentToCommit = unsavedChanges[selectedHook.id] || selectedHook.content;

    try {
        // Updated to use full hook object
         const updatedHook = await mockApi.updateHook(selectedHook, {
             content: contentToCommit
         });
         addLog(`Saved changes to ${selectedHook.filename}`, 'success');

        // Update local state
        setHooks(prev => prev.map(h => h.id === selectedHook.id ? updatedHook : h));
        
        // Clear unsaved changes
        setUnsavedChanges(prev => {
            const next = { ...prev };
            delete next[selectedHook.id];
            return next;
        });

        showToast('Changes saved successfully.', 'success');

    } catch (err: any) {
        showToast(err.message || "Save failed", 'error');
        addLog(`Error: ${err.message}`, 'error');
    } finally {
        setIsSaving(false);
    }
  };

  const handleDeploy = async () => {
     if (!selectedHook) return;
     if (!window.confirm("Confirm deploy to server?")) return;

     setIsDeploying(true);
     try {
         // Save first if pending
         if (unsavedChanges[selectedHook.id]) {
            // Updated to use full hook object
            await mockApi.updateHook(selectedHook, { content: unsavedChanges[selectedHook.id] });
         }

         const updatedHook = await mockApi.deployHook(selectedHook);
         setHooks(prev => prev.map(h => h.id === selectedHook.id ? updatedHook : h));
         setUnsavedChanges(prev => {
            const next = {...prev};
            delete next[selectedHook.id];
            return next;
         });
         
         addLog(`Deployed ${selectedHook.filename}`, 'success');
         showToast('Deployed successfully.', 'success');
     } catch(err: any) {
         showToast(err.message, 'error');
         addLog(`Deploy error: ${err.message}`, 'error');
     } finally {
         setIsDeploying(false);
     }
  };

  const handleDeployAll = async () => {
    if (!window.confirm("Are you sure you want to deploy ALL pending changes?")) {
        return;
    }

    setIsSaving(true);
    addLog("Starting batch deployment...", 'info');

    try {
        const hooksToDeploy = hooks.filter(h => unsavedChanges[h.id]); 
        
        for (const hook of hooksToDeploy) {
            const content = unsavedChanges[hook.id] || hook.content;
            if (unsavedChanges[hook.id]) {
                // Updated to use full hook object
                await mockApi.updateHook(hook, { content });
            }
            await mockApi.deployHook(hook); 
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

  const handleRename = async (id: string, newName: string) => {
      try {
          const hook = hooks.find(h => h.id === id);
          if (!hook) return;

          // Call rename API
          await mockApi.updateHook(hook, { filename: newName });
          
          // Refresh hooks list from backend to get new ID
          const refreshedHooks = await mockApi.getHooks();
          setHooks(refreshedHooks);
          
          // Select the renamed file
          const renamedHook = refreshedHooks.find(h => h.filename === newName);
          if (renamedHook) {
              setSelectedHookId(renamedHook.id);
          }
          
          addLog(`File renamed to ${newName}`, 'info');
          showToast('File renamed successfully.', 'success');
      } catch (err: any) {
          showToast(err.message, 'error');
          addLog(`Rename failed: ${err.message}`, 'error');
      }
  };

  const handleDelete = async (id: string) => {
      if (window.confirm('Are you sure you want to delete this file?')) {
        try {
            const hook = hooks.find(h => h.id === id);
            if (!hook) return;
            
            // Updated to use full hook object for correct active state handling
            await mockApi.deleteHook(hook);
            
            setHooks(prev => prev.filter(h => h.id !== id));
            if (selectedHookId === id) {
                const remaining = hooks.filter(h => h.id !== id);
                setSelectedHookId(remaining.length > 0 ? remaining[0].id : null);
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
      // Prompt for filename
      const name = prompt("Enter filename (e.g., myHook.pb.js):", `untitled_${Math.floor(Math.random()*1000)}.pb.js`);
      if (!name) return;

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

  const displayedContent = unsavedChanges[selectedHook.id] !== undefined ? unsavedChanges[selectedHook.id] : selectedHook.content;
  const hasChanges = unsavedChanges[selectedHook.id] !== undefined;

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
                {hasChanges && <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.6)]" title="Unsaved Changes"></span>}
                {(isSaving || isDeploying) && <Loader2 className="h-3 w-3 animate-spin text-gray-500 ml-2" />}
            </div>

            <div className="flex items-center gap-2">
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
                            onClick={handleSave}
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
                            onClick={handleDeploy}
                            disabled={isDeploying || isSaving}
                            className="flex items-center gap-2 px-4 py-1.5 bg-green-700 text-white rounded text-sm font-medium hover:bg-green-600 transition-colors ml-2 disabled:opacity-50"
                        >
                            {isDeploying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
                            Deploy
                        </button>
            </div>
        </div>

        <div className="flex-1 overflow-hidden relative flex flex-col">
            <div className="flex-1 overflow-hidden relative">
                <Editor 
                    key={`${selectedHook.id}-edit`}
                    file={selectedHook} 
                    content={displayedContent}
                    onChange={handleContentChange} 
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
        onPreviewVersion={() => {}} // Disabled
        currentPreviewVersion={null}
      />
      {/* CommitModal removed */}
    </div>
  );
};

export default App;