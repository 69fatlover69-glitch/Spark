import React, { useState, useEffect } from 'react';
import { Sparkles, X, RefreshCw, Trash2, Edit3, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Idea } from '../types';

interface RandomPickerProps {
  ideas: Idea[];
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<Idea>) => void;
}

export const RandomPicker: React.FC<RandomPickerProps> = ({ ideas, onDelete, onUpdate }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIdea, setSelectedIdea] = useState<Idea | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState('');

  const pickRandom = () => {
    if (ideas.length === 0) {
      setIsOpen(false);
      return;
    }
    
    setIsSpinning(true);
    setSelectedIdea(null);
    setIsEditing(false);
    
    setTimeout(() => {
      const randomIndex = Math.floor(Math.random() * ideas.length);
      const idea = ideas[randomIndex];
      setSelectedIdea(idea);
      setEditText(idea.text || '');
      setIsSpinning(false);
    }, 1000);
  };

  const handleDelete = () => {
    if (selectedIdea) {
      onDelete(selectedIdea.id);
      setSelectedIdea(null);
      pickRandom();
    }
  };

  const handleSave = () => {
    if (selectedIdea) {
      onUpdate(selectedIdea.id, { text: editText });
      setSelectedIdea({ ...selectedIdea, text: editText });
      setIsEditing(false);
    }
  };

  useEffect(() => {
    if (isOpen) pickRandom();
  }, [isOpen]);

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        disabled={ideas.length === 0}
        className="fixed bottom-8 right-8 bg-black text-white px-6 py-4 rounded-full shadow-2xl hover:scale-105 active:scale-95 transition-all flex items-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed z-40"
      >
        <Sparkles size={20} className="text-amber-400" />
        <span className="font-bold tracking-tight">Pick Random Idea</span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="absolute inset-0 bg-zinc-900/80 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b border-black/5 flex justify-between items-center bg-zinc-50">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Sparkles size={20} className="text-amber-500" />
                  Your Random Spark
                </h2>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-2 hover:bg-zinc-200 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-8 min-h-[400px] flex flex-col items-center justify-center text-center">
                {isSpinning ? (
                  <div className="flex flex-col items-center gap-4">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                    >
                      <RefreshCw size={48} className="text-zinc-300" />
                    </motion.div>
                    <p className="text-zinc-400 font-medium animate-pulse">Consulting the universe...</p>
                  </div>
                ) : selectedIdea ? (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="w-full space-y-6"
                  >
                    {selectedIdea.images && selectedIdea.images.length > 0 && (
                      <div className={`grid gap-2 ${
                        selectedIdea.images.length === 1 ? 'grid-cols-1' : 
                        selectedIdea.images.length === 2 ? 'grid-cols-2' : 
                        'grid-cols-2 sm:grid-cols-3'
                      }`}>
                        {selectedIdea.images.map((img, idx) => (
                          <div key={idx} className="rounded-2xl overflow-hidden border border-black/5 shadow-inner bg-zinc-50 max-h-[30vh]">
                            <img 
                              src={img} 
                              alt={`Selected Idea ${idx}`} 
                              className="w-full h-full object-contain"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                    
                    <div className="w-full">
                      {isEditing ? (
                        <textarea
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          className="w-full min-h-[120px] p-4 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-black/5 focus:border-black resize-none text-lg text-center"
                          autoFocus
                        />
                      ) : (
                        <p className="text-2xl font-medium text-zinc-900 leading-tight">
                          {selectedIdea.text || "A visual inspiration"}
                        </p>
                      )}
                    </div>
                    
                    <div className="pt-6 flex flex-wrap items-center justify-center gap-3">
                      {isEditing ? (
                        <>
                          <button
                            onClick={handleSave}
                            className="px-6 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all active:scale-95 flex items-center gap-2"
                          >
                            <Check size={18} />
                            Save Changes
                          </button>
                          <button
                            onClick={() => {
                              setIsEditing(false);
                              setEditText(selectedIdea.text);
                            }}
                            className="px-6 py-3 bg-zinc-100 text-zinc-600 rounded-xl font-bold hover:bg-zinc-200 transition-all active:scale-95"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={pickRandom}
                            className="px-6 py-3 bg-black text-white rounded-xl font-bold hover:bg-zinc-800 transition-all active:scale-95 flex items-center gap-2"
                          >
                            <RefreshCw size={18} />
                            Try Another
                          </button>
                          <button
                            onClick={() => setIsEditing(true)}
                            className="p-3 bg-zinc-100 text-zinc-600 rounded-xl hover:bg-zinc-200 transition-all active:scale-95"
                            title="Edit this spark"
                          >
                            <Edit3 size={20} />
                          </button>
                          <button
                            onClick={handleDelete}
                            className="p-3 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-all active:scale-95"
                            title="Delete this spark"
                          >
                            <Trash2 size={20} />
                          </button>
                        </>
                      )}
                    </div>
                  </motion.div>
                ) : (
                  <p className="text-zinc-400">No more sparks to show.</p>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
