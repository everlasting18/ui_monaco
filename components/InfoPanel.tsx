import React from 'react';
import { HookFile } from '../types';
import { Clock, User, GitCommit, ShieldCheck, ShieldAlert, Sparkles, X, History, Eye, ArrowLeft } from 'lucide-react';

interface InfoPanelProps {
  file: HookFile;
  aiAnalysis: string | null;
  loadingAI: boolean;
  onCloseAnalysis: () => void;
  onPreviewVersion: (version: number, content: string, date: string) => void;
  currentPreviewVersion: number | null;
}

const InfoPanel: React.FC<InfoPanelProps> = ({ 
  file, 
  aiAnalysis, 
  loadingAI, 
  onCloseAnalysis,
  onPreviewVersion,
  currentPreviewVersion
}) => {
  
  // Mock history generation based on the current version number
  const historyItems = React.useMemo(() => {
    return Array.from({ length: file.version }, (_, i) => {
      const v = file.version - i;
      const isCurrent = v === file.version;
      
      // Mock mock content for previous versions
      const mockContent = isCurrent 
        ? file.content 
        : `// [ARCHIVE] Content for ${file.filename} (v${v})\n// Retrieved from history snapshot.\n\nonRecordCreate((e) => {\n  // Logic for version ${v} was here...\n  console.log('Processing version ${v} logic');\n}, 'collection_${v}');`;

      const date = new Date(file.updated);
      date.setHours(date.getHours() - (i * 24)); // Mock time difference

      return {
        version: v,
        date: date.toISOString(),
        author: isCurrent ? (file.deployed_by || 'Draft') : 'admin@shop.com',
        note: isCurrent ? file.note : `Update logic for version ${v}`,
        content: mockContent
      };
    });
  }, [file]);

  return (
    <div className="w-80 bg-editor-sidebar border-l border-gray-700 flex flex-col h-full">
      <div className="p-4 border-b border-gray-700">
        <h3 className="text-sm font-bold text-gray-200 uppercase tracking-wide mb-1">Details</h3>
      </div>

      <div className="p-5 space-y-6 flex-1 overflow-y-auto custom-scrollbar">
        
        {/* Status Section */}
        <div className="space-y-3">
             <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Status</h4>
             <div className={`p-4 rounded-xl border flex items-center gap-3 transition-colors ${file.is_deployed 
                ? 'bg-green-500/10 border-green-500/20 shadow-[0_4px_20px_-12px_rgba(34,197,94,0.3)]' 
                : 'bg-orange-500/10 border-orange-500/20 shadow-[0_4px_20px_-12px_rgba(249,115,22,0.3)]'}`}>
                
                <div className={`p-2 rounded-lg ${file.is_deployed ? 'bg-green-500/20' : 'bg-orange-500/20'}`}>
                    {file.is_deployed ? <ShieldCheck className="text-green-400 h-5 w-5"/> : <ShieldAlert className="text-orange-400 h-5 w-5"/>}
                </div>
                <div>
                    <div className={`text-sm font-bold ${file.is_deployed ? 'text-green-100' : 'text-orange-100'}`}>
                        {file.is_deployed ? 'Active Deployment' : 'Draft Mode'}
                    </div>
                    <div className={`text-xs ${file.is_deployed ? 'text-green-400/70' : 'text-orange-400/70'}`}>
                        Current Version: <span className="font-mono">v{file.version}</span>
                    </div>
                </div>
            </div>
        </div>

        {/* AI Analysis Card */}
        {(aiAnalysis || loadingAI) && (
            <div className="space-y-2 animate-in fade-in slide-in-from-right-4 duration-500">
                 <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-purple-400/80 uppercase tracking-wider flex items-center gap-2">
                        <Sparkles className="h-3 w-3"/> Gemini Analysis
                    </h4>
                    {!loadingAI && <button onClick={onCloseAnalysis} className="text-gray-500 hover:text-white transition-colors"><X className="h-3 w-3"/></button>}
                 </div>
                 
                 <div className="bg-purple-500/5 border border-purple-500/10 rounded-xl p-4 text-sm text-gray-300 min-h-[100px] relative overflow-hidden group">
                    {loadingAI ? (
                        <div className="flex flex-col items-center justify-center h-24 gap-3 text-purple-300/50">
                            <div className="relative">
                                <div className="absolute inset-0 bg-purple-500 blur-xl opacity-20 animate-pulse"></div>
                                <Sparkles className="h-6 w-6 animate-spin-slow relative z-10"/>
                            </div>
                            <span className="text-xs animate-pulse">Analyzing logic...</span>
                        </div>
                    ) : (
                        <div className="prose prose-invert prose-sm max-w-none text-xs leading-relaxed opacity-90">
                            {aiAnalysis}
                        </div>
                    )}
                 </div>
            </div>
        )}

        {/* Timeline Section */}
        <div className="space-y-4 pt-2">
            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                <History className="h-3 w-3"/> Deployment History
            </h4>
            
            <div className="relative space-y-4">
                {/* Connector Line */}
                <div className="absolute left-[11px] top-3 bottom-3 w-px bg-gradient-to-b from-gray-700 via-gray-800 to-transparent"></div>

                {historyItems.map((item) => (
                    <div key={item.version} className="relative pl-8 group">
                        {/* Timeline Dot */}
                        <div className={`absolute left-0 top-1.5 w-[22px] h-[22px] rounded-full border-[3px] flex items-center justify-center bg-editor-sidebar z-10 transition-colors ${item.version === file.version ? 'border-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]' : 'border-gray-700 group-hover:border-gray-500'}`}>
                            <div className={`w-1.5 h-1.5 rounded-full ${item.version === file.version ? 'bg-blue-400' : 'bg-gray-600'}`}></div>
                        </div>
                        
                        <div className={`p-3 rounded-xl border transition-all duration-200 ${item.version === currentPreviewVersion ? 'bg-blue-500/10 border-blue-500/30' : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.04] hover:border-white/10'}`}>
                            <div className="flex items-start justify-between mb-1">
                                <div className="flex items-center gap-2">
                                    <span className={`text-xs font-bold font-mono px-1.5 py-0.5 rounded ${item.version === file.version ? 'bg-blue-500 text-white' : 'bg-gray-800 text-gray-400'}`}>
                                        v{item.version}
                                    </span>
                                    <span className="text-[10px] text-gray-500 uppercase font-medium">{new Date(item.date).toLocaleDateString()}</span>
                                </div>
                                
                                {item.version !== currentPreviewVersion && (
                                     <button 
                                        onClick={() => onPreviewVersion(item.version, item.content, item.date)}
                                        className="opacity-0 group-hover:opacity-100 transition-all p-1.5 hover:bg-blue-500 hover:text-white rounded-lg text-gray-400"
                                        title="View Snapshot"
                                    >
                                        <Eye className="h-3 w-3"/>
                                    </button>
                                )}
                            </div>
                            
                            <div className="text-xs text-gray-400 mt-2 line-clamp-2">
                                {item.note}
                            </div>
                            
                            <div className="flex items-center gap-2 mt-3 pt-2 border-t border-white/5">
                                <User className="h-3 w-3 text-gray-600"/>
                                <span className="text-[10px] text-gray-500">{item.author}</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>

      </div>
    </div>
  );
};

export default InfoPanel;