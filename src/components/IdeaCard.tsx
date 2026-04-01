import React, { useState } from 'react';
import { Trash2, Edit3, Check, X, Tag as TagIcon } from 'lucide-react';
import { Idea } from '../types';

interface IdeaCardProps {
  idea: Idea;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<Idea>) => void;
}

export const IdeaCard: React.FC<IdeaCardProps> = ({ idea, onDelete, onUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(idea.text || '');
  const [editTags, setEditTags] = useState<string[]>(idea.tags || []);
  const [tagInput, setTagInput] = useState('');

  const handleSave = () => {
    onUpdate(idea.id, { text: editText, tags: editTags });
    setIsEditing(false);
  };

  const addTag = () => {
    const trimmed = tagInput.trim().toLowerCase();
    if (trimmed && !editTags.includes(trimmed)) {
      setEditTags(prev => [...prev, trimmed]);
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setEditTags(prev => prev.filter(t => t !== tagToRemove));
  };

  const handleTagKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag();
    }
  };

  return (
    <div className="group bg-white rounded-2xl border border-black/5 p-4 hover:shadow-md transition-all duration-300">
      {idea.images && idea.images.length > 0 && (
        <div className={`mb-4 grid gap-2 ${
          idea.images.length === 1 ? 'grid-cols-1' : 
          idea.images.length === 2 ? 'grid-cols-2' : 
          'grid-cols-2 sm:grid-cols-3'
        }`}>
          {idea.images.map((img, idx) => (
            <div key={idx} className="rounded-xl overflow-hidden border border-black/5 bg-zinc-50 aspect-square sm:aspect-auto">
              <img 
                src={img} 
                alt={`Idea ${idx}`} 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          ))}
        </div>
      )}
      
      <div className="flex justify-between items-start gap-4">
        <div className="flex-1">
          {isEditing ? (
            <div className="space-y-3">
              <textarea
                value={editText}
                onChange={(e) => setEditText(e.target.value)}
                className="w-full min-h-[80px] p-2 border border-zinc-200 rounded-lg focus:ring-2 focus:ring-black/5 focus:border-black resize-none text-sm"
                autoFocus
              />
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1">
                  {editTags.map(tag => (
                    <span key={tag} className="inline-flex items-center gap-1 px-2 py-0.5 bg-zinc-100 text-zinc-600 rounded text-[10px] font-medium">
                      #{tag}
                      <button onClick={() => removeTag(tag)} className="hover:text-red-500">
                        <X size={10} />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-2 text-zinc-400 focus-within:text-zinc-800 transition-colors border-b border-zinc-100 pb-1">
                  <TagIcon size={14} />
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleTagKeyDown}
                    onBlur={addTag}
                    placeholder="Add tag..."
                    className="flex-1 bg-transparent border-none focus:ring-0 text-xs p-0"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-zinc-800 whitespace-pre-wrap leading-relaxed">
                {idea.text || <span className="text-zinc-300 italic">Image only idea</span>}
              </p>
              {idea.tags && idea.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {idea.tags.map(tag => (
                    <span key={tag} className="text-[10px] font-bold text-zinc-400 hover:text-black transition-colors cursor-default">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {isEditing ? (
            <>
              <button
                onClick={handleSave}
                className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                title="Save"
              >
                <Check size={18} />
              </button>
              <button
                onClick={() => {
                  setIsEditing(false);
                  setEditText(idea.text);
                }}
                className="p-2 text-zinc-400 hover:bg-zinc-50 rounded-lg transition-colors"
                title="Cancel"
              >
                <X size={18} />
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setIsEditing(true)}
                className="p-2 text-zinc-400 hover:text-zinc-800 hover:bg-zinc-50 rounded-lg transition-colors"
                title="Edit"
              >
                <Edit3 size={18} />
              </button>
              <button
                onClick={() => onDelete(idea.id)}
                className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title="Delete"
              >
                <Trash2 size={18} />
              </button>
            </>
          )}
        </div>
      </div>
      
      <div className="mt-4 pt-4 border-t border-black/5 flex justify-between items-center">
        <span className="text-[10px] uppercase tracking-wider font-semibold text-zinc-300">
          {new Date(idea.createdAt).toLocaleDateString()}
        </span>
      </div>
    </div>
  );
};
