import React, { useRef, useEffect } from 'react';
import { X, Terminal, Trash2, Clock, AlertCircle, CheckCircle2, Info } from 'lucide-react';

export interface LogEntry {
  id: string;
  timestamp: Date;
  level: 'info' | 'error' | 'success' | 'warning';
  message: string;
}

interface LogPanelProps {
  logs: LogEntry[];
  isOpen: boolean;
  onToggle: () => void;
  onClear: () => void;
}

const LogPanel: React.FC<LogPanelProps> = ({ logs, isOpen, onToggle, onClear }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom directly when logs change
  useEffect(() => {
    if (scrollRef.current && isOpen) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, isOpen]);

  if (!isOpen) return null;

  return (
    <div className="h-48 border-t border-soft bg-editor-bg flex flex-col transition-all duration-300">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-soft bg-white/[0.02]">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-gray-400" />
          <span className="text-xs font-bold text-gray-300 uppercase tracking-wider">System Logs</span>
          <span className="px-1.5 py-0.5 rounded-full bg-gray-800 text-[10px] text-gray-400 font-mono">
            {logs.length}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button 
            onClick={onClear}
            className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-white/5 rounded transition-colors"
            title="Clear Console"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <button 
            onClick={onToggle}
            className="p-1.5 text-gray-500 hover:text-white hover:bg-white/5 rounded transition-colors"
            title="Close Panel"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Log Content */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-1 font-mono text-xs custom-scrollbar">
        {logs.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-gray-600 space-y-2 opacity-50">
            <Terminal className="h-8 w-8" />
            <p>No logs to display</p>
          </div>
        ) : (
          logs.map((log) => (
            <div key={log.id} className="flex items-start gap-3 hover:bg-white/[0.02] p-1 rounded -mx-1 px-2 group">
              <span className="text-gray-600 shrink-0 select-none w-16">
                {log.timestamp.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute:'2-digit', second:'2-digit' })}
              </span>
              
              <div className="shrink-0 mt-0.5">
                {log.level === 'info' && <Info className="h-3 w-3 text-blue-400" />}
                {log.level === 'success' && <CheckCircle2 className="h-3 w-3 text-green-400" />}
                {log.level === 'warning' && <AlertCircle className="h-3 w-3 text-yellow-400" />}
                {log.level === 'error' && <X className="h-3 w-3 text-red-500" />}
              </div>

              <span className={`break-all ${
                log.level === 'error' ? 'text-red-300' :
                log.level === 'success' ? 'text-green-300' :
                log.level === 'warning' ? 'text-yellow-100' :
                'text-gray-300'
              }`}>
                {log.message}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default LogPanel;
