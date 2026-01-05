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

      <div className="p-4 space-y-6 flex-1 overflow-y-auto custom-scrollbar">
        
        {/* Status Card */}
        <div className={`p-4 rounded-lg border ${file.is_deployed ? 'bg-green-900/20 border-green-800' : 'bg-orange-900/20 border-orange-800'}`}>
            <div className="flex items-center gap-2 mb-2">
                {file.is_deployed ? <ShieldCheck className="text-green-500 h-5 w-5"/> : <ShieldAlert className="text-orange-500 h-5 w-5"/>}
                <span className={`font-semibold ${file.is_deployed ? 'text-green-400' : 'text-orange-400'}`}>
                    {file.is_deployed ? 'Active Deployment' : 'Draft / Undeployed'}
                </span>
            </div>
            <div className="text-xs text-gray-400">
                Current Version: <strong>v{file.version}</strong>
            </div>
        </div>

        {/* AI Section */}
        {(aiAnalysis || loadingAI) && (
            <div className="border-b border-gray-700 pb-6">
                 <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-bold text-purple-400 flex items-center gap-2">
                        <Sparkles className="h-4 w-4"/> Gemini Analysis
                    </h4>
                    {!loadingAI && <button onClick={onCloseAnalysis}><X className="h-4 w-4 text-gray-500 hover:text-white"/></button>}
                 </div>
                 
                 <div className="bg-purple-900/10 border border-purple-500/20 rounded-md p-3 text-sm text-gray-200 min-h-[100px]">
                    {loadingAI ? (
                        <div className="flex items-center gap-2 text-gray-400 animate-pulse">
                            <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce"></div>
                            Analyzing code...
                        </div>
                    ) : (
                        <div className="prose prose-invert prose-sm max-w-none text-xs whitespace-pre-wrap leading-relaxed">
                            {aiAnalysis}
                        </div>
                    )}
                 </div>
            </div>
        )}

        {/* Version History Timeline */}
        <div>
            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                <History className="h-3 w-3"/> Version History
            </h4>
            <div className="relative pl-4 border-l border-gray-700 space-y-6">
                {historyItems.map((item) => (
                    <div key={item.version} className="relative group">
                        {/* Timeline Dot */}
                        <div className={`absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full border-2 ${item.version === file.version ? 'bg-blue-500 border-blue-900' : 'bg-gray-700 border-editor-sidebar group-hover:bg-gray-500'} transition-colors`}></div>
                        
                        <div className="flex flex-col gap-1">
                            <div className="flex items-center justify-between">
                                <span className={`text-sm font-mono font-medium ${item.version === currentPreviewVersion ? 'text-blue-400' : 'text-gray-300'}`}>
                                    v{item.version}
                                </span>
                                {item.version === currentPreviewVersion ? (
                                    <span className="text-[10px] bg-blue-900/50 text-blue-300 px-1.5 py-0.5 rounded border border-blue-800">Viewing</span>
                                ) : (
                                    <button 
                                        onClick={() => onPreviewVersion(item.version, item.content, item.date)}
                                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-700 rounded text-gray-400 hover:text-white"
                                        title="View this version"
                                    >
                                        <Eye className="h-3 w-3"/>
                                    </button>
                                )}
                            </div>
                            <div className="text-xs text-gray-500">
                                {new Date(item.date).toLocaleDateString()} • {item.author}
                            </div>
                            <div className="text-xs text-gray-400 bg-gray-800/50 p-1.5 rounded border border-gray-700/50 mt-1">
                                {item.note}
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