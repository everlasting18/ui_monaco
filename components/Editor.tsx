import React, { useRef, useEffect, useCallback } from 'react';
import { HookFile } from '../types';
import { AlertCircle, Lock } from 'lucide-react';
import Editor, { Monaco, useMonaco } from '@monaco-editor/react';

interface EditorProps {
  file: HookFile;
  content: string;
  onChange: (newContent: string) => void;
  readOnly?: boolean;
  bannerMessage?: React.ReactNode;
}

const CodeEditor: React.FC<EditorProps> = ({ 
  file, 
  content, 
  onChange, 
  readOnly = false, 
  bannerMessage 
}) => {
  const editorRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const resizeObserverRef = useRef<ResizeObserver | null>(null);
  const monaco = useMonaco();
  
  // 1. Custom Validation / Error Highlighting
  const validateCode = useCallback((model: any, monacoInstance: Monaco) => {
    if (!model) return;
    
    const code = model.getValue();
    const markers: any[] = [];

    // Regex for forbidden browser globals
    const forbidden = [
      { regex: /\bwindow\b/g, msg: 'Global "window" is not available in server hooks.' },
      { regex: /\bdocument\b/g, msg: 'Global "document" is not available in server hooks.' },
      { regex: /\balert\(/g, msg: '"alert" is not supported. Use throw new Error().' },
    ];

    forbidden.forEach(({ regex, msg }) => {
      let match;
      regex.lastIndex = 0;
      while ((match = regex.exec(code)) !== null) {
        const startPos = model.getPositionAt(match.index);
        const endPos = model.getPositionAt(match.index + match[0].length);
        
        markers.push({
          severity: monacoInstance.MarkerSeverity.Error,
          startLineNumber: startPos.lineNumber,
          startColumn: startPos.column,
          endLineNumber: endPos.lineNumber,
          endColumn: endPos.column,
          message: msg,
          source: 'HookMaster Linter'
        });
      }
    });

    // Warning for console.log
    const logRegex = /\bconsole\.log\(/g;
    let match;
    while ((match = logRegex.exec(code)) !== null) {
      const startPos = model.getPositionAt(match.index);
      const endPos = model.getPositionAt(match.index + match[0].length);
      markers.push({
        severity: monacoInstance.MarkerSeverity.Warning,
        startLineNumber: startPos.lineNumber,
        startColumn: startPos.column,
        endLineNumber: endPos.lineNumber,
        endColumn: endPos.column,
        message: 'Consider using the built-in logger for production logs.',
        source: 'Best Practices'
      });
    }

    monacoInstance.editor.setModelMarkers(model, "owner", markers);
  }, []);

  // 2. Setup Monaco (Theme only)
  useEffect(() => {
    if (monaco) {
      monaco.editor.defineTheme('hookmaster-dark', {
        base: 'vs-dark',
        inherit: true,
        rules: [
          { token: 'comment', foreground: '6A9955', fontStyle: 'italic' },
          { token: 'keyword', foreground: '569CD6', fontStyle: 'bold' },
          { token: 'string', foreground: 'CE9178' },
          { token: 'identifier', foreground: '9CDCFE' },
          { token: 'type.identifier', foreground: '4EC9B0' }
        ],
        colors: {
          'editor.background': '#18181b', // Zinc 900
          'editor.lineHighlightBackground': '#27272a', // Zinc 800
          'editorLineNumber.foreground': '#52525b', // Zinc 600
          'editor.selectionBackground': '#2563eb40', // Blue with opacity
          'editor.inactiveSelectionBackground': '#3f3f4680'
        }
      });
      monaco.editor.setTheme('hookmaster-dark');
    }
  }, [monaco]);

  // Clean up observer on unmount
  useEffect(() => {
      return () => {
          if (resizeObserverRef.current) {
              resizeObserverRef.current.disconnect();
          }
      };
  }, []);

  const handleEditorDidMount = (editor: any, monacoInstance: Monaco) => {
    editorRef.current = editor;

    // Initial Validation
    validateCode(editor.getModel(), monacoInstance);

    // Validate on content change
    let debounceTimer: any;
    editor.onDidChangeModelContent(() => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        validateCode(editor.getModel(), monacoInstance);
      }, 500);
    });

    // Initialize ResizeObserver only after editor is mounted
    if (containerRef.current) {
        // Disconnect existing if any
        if (resizeObserverRef.current) {
            resizeObserverRef.current.disconnect();
        }

        resizeObserverRef.current = new ResizeObserver(() => {
            // Using requestAnimationFrame prevents "ResizeObserver loop limit exceeded" errors
            window.requestAnimationFrame(() => {
               if (editorRef.current) {
                 editorRef.current.layout();
               }
            });
        });
        
        resizeObserverRef.current.observe(containerRef.current);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-editor-bg h-full overflow-hidden relative font-mono text-sm">
      
      {bannerMessage && (
        <div className="bg-yellow-900/30 border-b border-yellow-700/50 px-4 py-2 flex items-center gap-2 text-yellow-200 text-xs shadow-sm z-10 shrink-0">
          <AlertCircle className="h-3 w-3" />
          {bannerMessage}
        </div>
      )}

      <div ref={containerRef} className="flex-1 relative overflow-hidden group">
        <Editor
          height="100%"
          defaultLanguage="javascript"
          path={file.filename}
          value={content}
          onChange={(value) => onChange(value || '')}
          theme="hookmaster-dark"
          onMount={handleEditorDidMount}
          options={{
            readOnly: readOnly,
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 14,
            lineHeight: 24,
            minimap: { enabled: true, scale: 0.75 },
            scrollBeyondLastLine: false,
            automaticLayout: false, // Managed manually
            padding: { top: 16, bottom: 16 },
            smoothScrolling: true,
            cursorBlinking: 'smooth',
            cursorSmoothCaretAnimation: 'on',
            formatOnPaste: true,
            formatOnType: true,
            renderWhitespace: 'selection',
            bracketPairColorization: { enabled: true },
            guides: {
                bracketPairs: true,
                indentation: true
            },
            fontLigatures: true,
          }}
        />

        {readOnly && (
            <div className="absolute top-4 right-8 text-gray-600 pointer-events-none opacity-50 z-20">
                <Lock className="h-12 w-12" />
            </div>
        )}
      </div>
      
      {/* Footer Info / Language Status */}
      <div className="h-6 bg-[#007acc] text-white text-[10px] flex items-center justify-between px-3 shrink-0 select-none z-10">
          <div className="flex items-center gap-3">
              <span>Javascript</span>
              <span>UTF-8</span>
          </div>
          <div className="flex items-center gap-3">
             {readOnly ? <span>READ ONLY</span> : <span>Ln {content.split('\n').length}</span>}
          </div>
      </div>
    </div>
  );
};

export default CodeEditor;