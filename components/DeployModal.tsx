import React, { useState, useEffect } from 'react';
import { Rocket, X, MessageSquare } from 'lucide-react';

interface DeployModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (note: string) => void;
  filename: string;
  nextVersion: number;
}

const DeployModal: React.FC<DeployModalProps> = ({ isOpen, onClose, onConfirm, filename, nextVersion }) => {
  const [note, setNote] = useState('');

  // Reset note when modal opens
  useEffect(() => {
    if (isOpen) {
        setNote('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(note.trim() || `Update v${nextVersion}`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-editor-sidebar border border-gray-700 w-[500px] rounded-lg shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Rocket className="h-5 w-5 text-green-500"/>
                Deploy {filename}
            </h2>
            <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
                <X className="h-5 w-5"/>
            </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
            <div className="bg-green-900/10 border border-green-500/20 rounded p-3 mb-4 flex items-center justify-between">
                <span className="text-sm text-green-300">Target Version:</span>
                <span className="text-lg font-mono font-bold text-green-400">v{nextVersion}</span>
            </div>

            <div className="mb-6">
                <label className="block text-sm font-medium text-gray-300 mb-2 flex items-center gap-2">
                    <MessageSquare className="h-4 w-4"/>
                    Version Note / Changelog
                </label>
                <textarea 
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Describe what changed in this version..."
                    className="w-full h-32 bg-gray-900 border border-gray-700 rounded-md p-3 text-sm text-white focus:border-green-500 focus:ring-1 focus:ring-green-500 outline-none resize-none placeholder-gray-600"
                    autoFocus
                />
            </div>

            <div className="flex items-center gap-3 justify-end">
                <button 
                    type="button" 
                    onClick={onClose}
                    className="px-4 py-2 text-sm text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-colors"
                >
                    Cancel
                </button>
                <button 
                    type="submit"
                    className="px-6 py-2 bg-green-600 hover:bg-green-500 text-white text-sm font-bold rounded shadow-lg shadow-green-900/20 transition-all flex items-center gap-2"
                >
                    <Rocket className="h-4 w-4" />
                    Deploy Version
                </button>
            </div>
        </form>
      </div>
    </div>
  );
};

export default DeployModal;