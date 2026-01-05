import React, { useState, useEffect } from 'react';
import { Rocket, Save, X, MessageSquare } from 'lucide-react';

interface CommitModalProps {
  isOpen: boolean;
  mode: 'save' | 'deploy';
  onClose: () => void;
  onConfirm: (note: string) => void;
  filename: string;
  version: number;
  initialNote?: string;
}

const CommitModal: React.FC<CommitModalProps> = ({ isOpen, mode, onClose, onConfirm, filename, version, initialNote = '' }) => {
  const [note, setNote] = useState(initialNote);

  // Reset note when modal opens
  useEffect(() => {
    if (isOpen) {
        setNote(initialNote);
    }
  }, [isOpen, initialNote]);

  if (!isOpen) return null;

  const isDeploy = mode === 'deploy';
  const title = isDeploy ? `Deploy ${filename}` : `Save ${filename}`;
  const targetVersion = isDeploy ? version + 1 : version; // Deploy increments, Save keeps current (draft)
  const confirmLabel = isDeploy ? 'Deploy Version' : 'Save Changes';
  const Icon = isDeploy ? Rocket : Save;
  const colorClass = isDeploy ? 'text-green-500' : 'text-blue-500';
  const bgClass = isDeploy ? 'bg-green-600 hover:bg-green-500' : 'bg-blue-600 hover:bg-blue-500';
  const borderClass = isDeploy ? 'focus:border-green-500 focus:ring-green-500' : 'focus:border-blue-500 focus:ring-blue-500';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(note.trim() || (isDeploy ? `Update v${targetVersion}` : `Manual save`));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-editor-sidebar border border-gray-700 w-[500px] rounded-lg shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Icon className={`h-5 w-5 ${colorClass}`}/>
                {title}
            </h2>
            <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
                <X className="h-5 w-5"/>
            </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
            <div className={`bg-gray-900/30 border border-gray-700 rounded p-3 mb-4 flex items-center justify-between`}>
                <span className="text-sm text-gray-400">Target State:</span>
                <div className="text-right">
                    <span className={`block font-mono font-bold ${colorClass}`}>
                        {isDeploy ? `v${targetVersion}` : 'Draft / Modified'}
                    </span>
                    <span className="text-xs text-gray-500">
                        {isDeploy ? 'Ready for production' : 'Work in progress'}
                    </span>
                </div>
            </div>

            <div className="mb-6">
                <label className="block text-sm font-medium text-gray-300 mb-2 flex items-center gap-2">
                    <MessageSquare className="h-4 w-4"/>
                    {isDeploy ? 'Version Note' : 'Save Note'}
                </label>
                <textarea 
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={isDeploy ? "Describe what changed in this release..." : "Briefly describe your changes..."}
                    className={`w-full h-32 bg-gray-900 border border-gray-700 rounded-md p-3 text-sm text-white outline-none resize-none placeholder-gray-600 focus:ring-1 ${borderClass}`}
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
                    className={`px-6 py-2 text-white text-sm font-bold rounded shadow-lg transition-all flex items-center gap-2 ${bgClass}`}
                >
                    <Icon className="h-4 w-4" />
                    {confirmLabel}
                </button>
            </div>
        </form>
      </div>
    </div>
  );
};

export default CommitModal;