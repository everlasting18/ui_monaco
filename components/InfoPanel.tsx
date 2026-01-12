import React, { useState } from 'react';
import { HookFile } from '../types';
import { Send, Copy, Check, Zap, Clock, Database, ChevronDown, ChevronRight, Trash2 } from 'lucide-react';

interface InfoPanelProps {
  file: HookFile;
  aiAnalysis: string | null;
  loadingAI: boolean;
  onCloseAnalysis: () => void;
}

interface RequestHistory {
  id: string;
  method: string;
  url: string;
  status: number;
  time: number;
  timestamp: Date;
}

const InfoPanel: React.FC<InfoPanelProps> = ({ file }) => {
  const [method, setMethod] = useState('GET');
  const [url, setUrl] = useState('http://localhost:8090/api/');
  const [headers, setHeaders] = useState('{\n  "Content-Type": "application/json"\n}');
  const [body, setBody] = useState('{\n  \n}');
  const [response, setResponse] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeSection, setActiveSection] = useState<'headers' | 'body' | 'response'>('body');
  const [history, setHistory] = useState<RequestHistory[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  const handleSendRequest = async () => {
    setIsLoading(true);
    setResponse(null);
    setActiveSection('response');
    
    try {
      const parsedHeaders = JSON.parse(headers);
      const options: RequestInit = {
        method,
        headers: parsedHeaders,
      };

      if (method !== 'GET' && body.trim()) {
        options.body = body;
      }

      const startTime = Date.now();
      const res = await fetch(url, options);
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      
      const contentType = res.headers.get('content-type');
      let data;
      
      if (contentType?.includes('application/json')) {
        data = await res.json();
      } else {
        data = await res.text();
      }

      const newResponse = {
        status: res.status,
        statusText: res.statusText,
        time: responseTime,
        data,
        headers: Object.fromEntries(res.headers.entries())
      };

      setResponse(newResponse);

      // Add to history
      setHistory(prev => [{
        id: Date.now().toString(),
        method,
        url,
        status: res.status,
        time: responseTime,
        timestamp: new Date()
      }, ...prev.slice(0, 9)]); // Keep last 10

    } catch (err: any) {
      setResponse({
        status: 0,
        statusText: 'Error',
        time: 0,
        data: { error: err.message },
        headers: {}
      });
    } finally {
      setIsLoading(false);
    }
  };

  const copyResponse = () => {
    if (response) {
      navigator.clipboard.writeText(JSON.stringify(response.data, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const loadFromHistory = (item: RequestHistory) => {
    setMethod(item.method);
    setUrl(item.url);
    setShowHistory(false);
  };

  const clearHistory = () => {
    setHistory([]);
  };

  const getMethodColor = (m: string) => {
    switch(m) {
      case 'GET': return 'text-green-400 bg-green-500/10 border-green-500/20';
      case 'POST': return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
      case 'PUT': return 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20';
      case 'DELETE': return 'text-red-400 bg-red-500/10 border-red-500/20';
      case 'PATCH': return 'text-purple-400 bg-purple-500/10 border-purple-500/20';
      default: return 'text-gray-400 bg-gray-500/10 border-gray-500/20';
    }
  };

  return (
    <div className="w-96 bg-gradient-to-b from-gray-900 to-gray-950 border-l border-gray-800 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-800 bg-gradient-to-r from-blue-500/5 to-purple-500/5">
        <div className="flex items-center gap-2 mb-1">
          <Zap className="h-4 w-4 text-blue-400" />
          <h3 className="text-sm font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400 uppercase tracking-wide">
            API Tester
          </h3>
        </div>
        <p className="text-xs text-gray-500">Test your endpoints in real-time</p>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {/* Request Section */}
        <div className="p-4 space-y-4">
          {/* Method & URL */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Request</label>
              <button
                onClick={() => setShowHistory(!showHistory)}
                className="text-xs text-gray-500 hover:text-gray-300 transition-colors flex items-center gap-1"
              >
                {showHistory ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                History ({history.length})
              </button>
            </div>

            {/* History Dropdown */}
            {showHistory && history.length > 0 && (
              <div className="bg-gray-900 border border-gray-800 rounded-lg p-2 space-y-1 animate-in slide-in-from-top-2 duration-200">
                <div className="flex items-center justify-between px-2 pb-1 border-b border-gray-800">
                  <span className="text-xs text-gray-500 font-medium">Recent Requests</span>
                  <button
                    onClick={clearHistory}
                    className="text-xs text-red-400 hover:text-red-300 transition-colors flex items-center gap-1"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
                {history.map(item => (
                  <button
                    key={item.id}
                    onClick={() => loadFromHistory(item)}
                    className="w-full text-left px-2 py-1.5 rounded hover:bg-gray-800 transition-colors group"
                  >
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${getMethodColor(item.method)}`}>
                        {item.method}
                      </span>
                      <span className="text-xs text-gray-400 truncate flex-1 font-mono">{item.url}</span>
                      <span className={`text-xs ${item.status >= 200 && item.status < 300 ? 'text-green-400' : 'text-red-400'}`}>
                        {item.status}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className={`px-3 py-2.5 rounded-lg text-xs font-bold border transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/50 ${getMethodColor(method)}`}
              >
                <option>GET</option>
                <option>POST</option>
                <option>PUT</option>
                <option>DELETE</option>
                <option>PATCH</option>
              </select>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Enter endpoint URL"
                className="flex-1 bg-gray-900 text-white px-4 py-2.5 rounded-lg text-xs border border-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-mono transition-all"
              />
            </div>
          </div>

          {/* Tabs for Headers/Body */}
          <div className="space-y-3">
            <div className="flex gap-2 border-b border-gray-800">
              <button
                onClick={() => setActiveSection('headers')}
                className={`px-3 py-2 text-xs font-medium transition-all ${
                  activeSection === 'headers'
                    ? 'text-blue-400 border-b-2 border-blue-400'
                    : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                Headers
              </button>
              {method !== 'GET' && (
                <button
                  onClick={() => setActiveSection('body')}
                  className={`px-3 py-2 text-xs font-medium transition-all ${
                    activeSection === 'body'
                      ? 'text-blue-400 border-b-2 border-blue-400'
                      : 'text-gray-500 hover:text-gray-300'
                  }`}
                >
                  Body
                </button>
              )}
            </div>

            {/* Headers Editor */}
            {activeSection === 'headers' && (
              <div className="animate-in fade-in slide-in-from-top-2 duration-200">
                <textarea
                  value={headers}
                  onChange={(e) => setHeaders(e.target.value)}
                  className="w-full bg-gray-950 text-gray-300 px-4 py-3 rounded-lg text-xs border border-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-mono resize-none transition-all"
                  rows={6}
                  placeholder='{\n  "Content-Type": "application/json"\n}'
                />
              </div>
            )}

            {/* Body Editor */}
            {activeSection === 'body' && method !== 'GET' && (
              <div className="animate-in fade-in slide-in-from-top-2 duration-200">
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full bg-gray-950 text-gray-300 px-4 py-3 rounded-lg text-xs border border-gray-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-mono resize-none transition-all"
                  rows={8}
                  placeholder='{\n  "key": "value"\n}'
                />
              </div>
            )}
          </div>

          {/* Send Button */}
          <button
            onClick={handleSendRequest}
            disabled={isLoading}
            className="w-full bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white px-4 py-3 rounded-lg text-xs font-bold uppercase tracking-wide transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20 hover:shadow-blue-500/40"
          >
            {isLoading ? (
              <>
                <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Send Request
              </>
            )}
          </button>
        </div>

        {/* Response Section */}
        {response && (
          <div className="p-4 pt-0 space-y-3 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-gray-500" />
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Response</label>
              </div>
              <button
                onClick={copyResponse}
                className="text-gray-500 hover:text-white transition-colors p-1.5 rounded hover:bg-gray-800"
                title="Copy response"
              >
                {copied ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            
            {/* Status Info */}
            <div className="flex items-center gap-3 p-3 bg-gray-900 border border-gray-800 rounded-lg">
              <div className={`px-3 py-1.5 rounded-lg font-bold text-xs border ${
                response.status >= 200 && response.status < 300
                  ? 'bg-green-500/10 text-green-400 border-green-500/20'
                  : response.status >= 400
                  ? 'bg-red-500/10 text-red-400 border-red-500/20'
                  : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
              }`}>
                {response.status} {response.statusText}
              </div>
              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                <Clock className="h-3 w-3" />
                <span className="font-mono">{response.time}ms</span>
              </div>
            </div>

            {/* Response Body */}
            <div className="bg-gray-950 border border-gray-800 rounded-lg overflow-hidden">
              <div className="bg-gray-900 px-3 py-2 border-b border-gray-800">
                <span className="text-xs font-medium text-gray-400">Response Body</span>
              </div>
              <div className="p-4 max-h-96 overflow-y-auto custom-scrollbar">
                <pre className="text-xs text-gray-300 font-mono whitespace-pre-wrap break-words leading-relaxed">
                  {JSON.stringify(response.data, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default InfoPanel;