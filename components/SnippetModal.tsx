import React, { useState } from 'react';
import { CodeSnippet } from '../types';
import { X, Plus, Trash2, Code } from 'lucide-react';

interface SnippetModalProps {
  isOpen: boolean;
  onClose: () => void;
  snippets: CodeSnippet[];
  onAdd: (snippet: CodeSnippet) => void;
  onDelete: (id: string) => void;
}

const SnippetModal: React.FC<SnippetModalProps> = ({ isOpen, onClose, snippets, onAdd, onDelete }) => {
  const [newTrigger, setNewTrigger] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [newCode, setNewCode] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTrigger && newCode) {
        onAdd({
            id: Date.now().toString(),
            trigger: newTrigger,
            label: newLabel || newTrigger,
            code: newCode
        });
        setNewTrigger('');
        setNewLabel('');
        setNewCode('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-editor-sidebar border border-gray-700 w-[600px] h-[500px] rounded-lg shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Code className="h-5 w-5 text-blue-400"/>
                Manage Snippets
            </h2>
            <button onClick={onClose} className="text-gray-400 hover:text-white">
                <X className="h-5 w-5"/>
            </button>
        </div>

        {/* Content */}
        <div className="flex-1 flex overflow-hidden">
            {/* List */}
            <div className="w-1/3 border-r border-gray-700 overflow-y-auto p-2 bg-gray-900/30">
                {snippets.length === 0 && <div className="text-xs text-gray-500 text-center mt-4">No snippets</div>}
                {snippets.map(s => (
                    <div key={s.id} className="group flex items-center justify-between p-2 rounded hover:bg-gray-700 mb-1 transition-colors">
                        <div className="overflow-hidden">
                            <div className="text-sm text-blue-300 font-mono truncate">{s.trigger}</div>
                            <div className="text-xs text-gray-400 truncate">{s.label}</div>
                        </div>
                        <button onClick={() => onDelete(s.id)} className="text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Trash2 className="h-3 w-3"/>
                        </button>
                    </div>
                ))}
            </div>

            {/* Form */}
            <div className="flex-1 p-4 overflow-y-auto bg-gray-900/50">
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-medium text-gray-400 mb-1">Trigger (Tab to expand)</label>
                        <input 
                            value={newTrigger}
                            onChange={e => setNewTrigger(e.target.value.trim())}
                            placeholder="e.g. log"
                            className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:border-blue-500 outline-none font-mono"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-400 mb-1">Label (Optional)</label>
                        <input 
                            value={newLabel}
                            onChange={e => setNewLabel(e.target.value)}
                            placeholder="Console Log"
                            className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:border-blue-500 outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-gray-400 mb-1">Code snippet</label>
                        <textarea 
                            value={newCode}
                            onChange={e => setNewCode(e.target.value)}
                            placeholder="console.log();"
                            className="w-full h-32 bg-gray-800 border border-gray-700 rounded px-3 py-2 text-sm text-white focus:border-blue-500 outline-none font-mono resize-none custom-scrollbar"
                            required
                        />
                    </div>
                    <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium py-2 rounded flex items-center justify-center gap-2 transition-colors shadow-lg shadow-blue-900/20">
                        <Plus className="h-4 w-4"/> Add Snippet
                    </button>
                </form>
                
                <div className="mt-6 p-3 bg-blue-900/10 border border-blue-900/30 rounded text-xs text-blue-200">
                    <strong>Tip:</strong> Type the trigger word in the editor and press <strong>Tab</strong> to instantly insert the snippet.
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default SnippetModal;