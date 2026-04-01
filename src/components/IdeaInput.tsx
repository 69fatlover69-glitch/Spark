import React, { useState, useRef, useEffect } from 'react';
import { Plus, Image as ImageIcon, X, Sparkles, Loader2, Tag as TagIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Idea } from '../types';
import { aiService } from '../services/aiService';

interface IdeaInputProps {
  onAdd: (idea: Omit<Idea, 'id' | 'createdAt'>) => void;
  ideas: Idea[];
}

export const IdeaInput: React.FC<IdeaInputProps> = ({ onAdd, ideas }) => {
  const [text, setText] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach((file: File) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setImages(prev => [...prev, reader.result as string]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const blob = items[i].getAsFile();
        if (blob) {
          const reader = new FileReader();
          reader.onloadend = () => {
            setImages(prev => [...prev, reader.result as string]);
          };
          reader.readAsDataURL(blob);
        }
      }
    }
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const addTag = () => {
    const trimmed = tagInput.trim().toLowerCase();
    if (trimmed && !tags.includes(trimmed)) {
      setTags(prev => [...prev, trimmed]);
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(prev => prev.filter(t => t !== tagToRemove));
  };

  const handleTagKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag();
    }
  };

  const handleGenerateAI = async () => {
    if (ideas.length === 0) return;
    setIsGenerating(true);
    setIsExpanded(true);
    try {
      const result = await aiService.generateIdea(ideas);
      setText(result.text);
      if (result.tags && result.tags.length > 0) {
        setTags(prev => {
          const newTags = [...prev];
          result.tags.forEach(tag => {
            if (!newTags.includes(tag)) newTags.push(tag);
          });
          return newTags;
        });
      }
    } catch (error) {
      console.error('AI Generation Error:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim() || images.length > 0) {
      onAdd({ text, images, tags });
      setText('');
      setImages([]);
      setTags([]);
      setTagInput('');
      setIsExpanded(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto mb-8">
      <form 
        onSubmit={handleSubmit}
        onPaste={handlePaste}
        className={`bg-white rounded-2xl border border-black/5 shadow-sm transition-all duration-300 overflow-hidden ${isExpanded ? 'ring-2 ring-black/5' : ''}`}
      >
        <div className="p-4">
          {!isExpanded ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsExpanded(true)}
                className="flex-1 flex items-center gap-3 text-zinc-400 hover:text-zinc-600 transition-colors py-2"
              >
                <Plus size={20} />
                <span>Capture a new idea... (Text or Paste Images)</span>
              </button>
              {ideas.length > 0 && (
                <button
                  type="button"
                  onClick={handleGenerateAI}
                  disabled={isGenerating}
                  className="flex items-center gap-2 px-3 py-2 bg-zinc-50 hover:bg-zinc-100 text-zinc-600 rounded-xl transition-all active:scale-95 disabled:opacity-50"
                  title="Generate with AI"
                >
                  {isGenerating ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} className="text-amber-500" />}
                  <span className="text-sm font-medium">AI Spark</span>
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <textarea
                autoFocus
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="What's the idea?"
                className="w-full min-h-[100px] resize-none border-none focus:ring-0 text-lg placeholder:text-zinc-300"
              />

              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <AnimatePresence>
                    {tags.map((tag) => (
                      <motion.span
                        key={tag}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        className="inline-flex items-center gap-1 px-2 py-1 bg-zinc-100 text-zinc-600 rounded-lg text-xs font-medium group"
                      >
                        #{tag}
                        <button
                          type="button"
                          onClick={() => removeTag(tag)}
                          className="hover:text-red-500 transition-colors"
                        >
                          <X size={12} />
                        </button>
                      </motion.span>
                    ))}
                  </AnimatePresence>
                </div>

                <div className="flex items-center gap-2 text-zinc-400 focus-within:text-zinc-800 transition-colors">
                  <TagIcon size={16} />
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={handleTagKeyDown}
                    onBlur={addTag}
                    placeholder="Add tags (press Enter or comma)..."
                    className="flex-1 bg-transparent border-none focus:ring-0 text-sm p-0 placeholder:text-zinc-300"
                  />
                </div>
              </div>
              
              <AnimatePresence>
                {images.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {images.map((img, idx) => (
                      <motion.div 
                        key={idx}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="relative group"
                      >
                        <img 
                          src={img} 
                          alt={`Preview ${idx}`} 
                          className="h-32 w-auto rounded-lg border border-black/5 object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(idx)}
                          className="absolute -top-2 -right-2 bg-black text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                        >
                          <X size={14} />
                        </button>
                      </motion.div>
                    ))}
                  </div>
                )}
              </AnimatePresence>

              <div className="flex items-center justify-between pt-2 border-t border-black/5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2 text-zinc-500 hover:bg-zinc-100 rounded-lg transition-colors"
                    title="Upload Images"
                  >
                    <ImageIcon size={20} />
                  </button>
                  {ideas.length > 0 && (
                    <button
                      type="button"
                      onClick={handleGenerateAI}
                      disabled={isGenerating}
                      className="p-2 text-zinc-500 hover:bg-zinc-100 rounded-lg transition-colors flex items-center gap-2"
                      title="Regenerate with AI"
                    >
                      {isGenerating ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} className="text-amber-500" />}
                    </button>
                  )}
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleImageUpload}
                    accept="image/*"
                    multiple
                    className="hidden"
                  />
                </div>
                
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsExpanded(false);
                      setText('');
                      setImages([]);
                    }}
                    className="px-4 py-2 text-zinc-500 hover:text-zinc-800 font-medium transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!text.trim() && images.length === 0}
                    className="px-6 py-2 bg-black text-white rounded-xl font-medium hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95"
                  >
                    Save Idea
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </form>
    </div>
  );
};
