import React, { useState, useEffect } from 'react';
import { Idea } from './types';
import { IdeaInput } from './components/IdeaInput';
import { IdeaCard } from './components/IdeaCard';
import { RandomPicker } from './components/RandomPicker';
import { Lightbulb, Search, Filter, Download, Upload, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db } from './services/db';

const STORAGE_KEY = 'spark_ideas_v1';

const generateId = () => {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
  } catch (e) {}
  return Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
};

export default function App() {
  const [activeTab, setActiveTab] = useState<'capture' | 'collection'>('capture');
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;
  const [isLoaded, setIsLoaded] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Load ideas from IndexedDB (with localStorage migration)
  useEffect(() => {
    const initData = async () => {
      try {
        await db.init();
        let savedIdeas = await db.getAll();

        // Migration from localStorage
        if (savedIdeas.length === 0) {
          const legacyData = localStorage.getItem(STORAGE_KEY);
          if (legacyData) {
            try {
              const parsed = JSON.parse(legacyData);
              if (Array.isArray(parsed) && parsed.length > 0) {
                // Normalize legacy data: convert imageUrl to images array
                const normalized = parsed.map((item: any) => ({
                  ...item,
                  images: item.images || (item.imageUrl ? [item.imageUrl] : [])
                }));
                await db.saveAll(normalized);
                savedIdeas = normalized;
              }
            } catch (e) {
              console.error('Migration failed', e);
            }
          }
        }

        // Ensure all loaded ideas have images and tags arrays
        const normalizedIdeas = savedIdeas.map((item: any) => ({
          ...item,
          images: item.images || (item.imageUrl ? [item.imageUrl] : []),
          tags: item.tags || []
        }));

        setIdeas(normalizedIdeas.sort((a, b) => b.createdAt - a.createdAt));
      } catch (e) {
        console.error('Failed to initialize database', e);
      } finally {
        setIsLoaded(true);
      }
    };

    initData();
  }, []);

  const addIdea = async (newIdea: Omit<Idea, 'id' | 'createdAt'>) => {
    const idea: Idea = {
      ...newIdea,
      id: generateId(),
      createdAt: Date.now(),
    };
    
    // Update state immediately
    setIdeas(prev => [idea, ...prev]);
    
    // Persist to DB
    try {
      await db.save(idea);
    } catch (e) {
      console.error('Failed to save idea', e);
    }
  };

  const deleteIdea = async (id: string) => {
    setIdeas(prev => prev.filter(i => i.id !== id));
    try {
      await db.delete(id);
    } catch (e) {
      console.error('Failed to delete idea', e);
    }
  };

  const updateIdea = async (id: string, updates: Partial<Idea>) => {
    setIdeas(prev => prev.map(i => i.id === id ? { ...i, ...updates } : i));
    
    const ideaToUpdate = ideas.find(i => i.id === id);
    if (ideaToUpdate) {
      try {
        await db.save({ ...ideaToUpdate, ...updates });
      } catch (e) {
        console.error('Failed to update idea', e);
      }
    }
  };

  const exportSparks = () => {
    try {
      const dataStr = JSON.stringify(ideas, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = `spark-backup-${new Date().toISOString().split('T')[0]}.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
    } catch (e) {
      console.error('Export failed', e);
    }
  };

  const [importStatus, setImportStatus] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const importSparks = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportStatus({ message: 'Reading file...', type: 'info' });

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const content = event.target?.result as string;
        if (!content) throw new Error('File is empty');
        
        const importedData = JSON.parse(content);
        
        if (!Array.isArray(importedData)) {
          throw new Error('Invalid format: Expected an array of sparks');
        }

        // Basic validation and normalization
        const validSparks: Idea[] = importedData
          .filter(item => item && (typeof item.text === 'string' || typeof item.imageUrl === 'string' || Array.isArray(item.images)))
          .map(item => ({
            id: item.id || generateId(),
            text: item.text || '',
            images: Array.isArray(item.images) ? item.images : (item.imageUrl ? [item.imageUrl] : []),
            tags: Array.isArray(item.tags) ? item.tags : [],
            createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now()
          }));
        
        if (validSparks.length === 0) {
          setImportStatus({ message: 'No valid sparks found in the file.', type: 'error' });
          return;
        }

        // Merge logic
        const existingIds = new Set(ideas.map(i => i.id));
        const newSparks = validSparks.filter(s => !existingIds.has(s.id));
        
        if (newSparks.length === 0) {
          setImportStatus({ message: 'All sparks are already in your collection.', type: 'info' });
          return;
        }

        // Update state
        setIdeas(prev => [...newSparks, ...prev]);
        
        // Persist to DB
        try {
          await db.saveAll(newSparks);
          setImportStatus({ message: `Successfully imported ${newSparks.length} new sparks!`, type: 'success' });
          
          // Clear status after 3 seconds
          setTimeout(() => setImportStatus(null), 3000);
        } catch (dbErr) {
          console.error('Failed to save to database', dbErr);
          setImportStatus({ message: 'Imported to screen, but failed to save to database.', type: 'error' });
        }
      } catch (err) {
        console.error('Import failed', err);
        setImportStatus({ 
          message: `Import failed: ${err instanceof Error ? err.message : 'Unknown error'}`, 
          type: 'error' 
        });
      }
    };

    reader.onerror = () => {
      setImportStatus({ message: 'Error reading the file.', type: 'error' });
    };

    reader.readAsText(file);
    if (e.target) e.target.value = '';
  };

  const filteredIdeas = ideas.filter(idea => {
    const query = searchQuery.toLowerCase();
    const matchesText = (idea.text || '').toLowerCase().includes(query);
    const matchesTags = (idea.tags || []).some(tag => tag.toLowerCase().includes(query));
    return matchesText || matchesTags;
  });

  const uniqueTags = Array.from(new Set(ideas.flatMap(i => i.tags || []))).sort();

  const totalPages = Math.ceil(filteredIdeas.length / ITEMS_PER_PAGE);
  const paginatedIdeas = filteredIdeas.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  return (
    <div className="min-h-screen bg-[#F9F9F8] text-zinc-900 font-sans selection:bg-zinc-200">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#F9F9F8]/80 backdrop-blur-md border-b border-black/5">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
              <Lightbulb size={18} className="text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">Spark</h1>
          </div>
          
          <div className="flex-1 max-w-md mx-8 hidden sm:block">
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 group-focus-within:text-zinc-800 transition-colors" size={16} />
              <input 
                type="text"
                placeholder="Search your sparks..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                  if (activeTab !== 'collection') setActiveTab('collection');
                }}
                className="w-full bg-zinc-100 border-none rounded-xl py-2 pl-10 pr-4 focus:ring-2 focus:ring-black/5 transition-all outline-none text-sm"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <div className="flex items-center gap-1 border-r border-black/5 pr-2 sm:pr-4">
              <button
                onClick={exportSparks}
                className="p-2 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-all"
                title="Export Sparks (JSON)"
              >
                <Download size={18} />
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="p-2 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-all"
                title="Import Sparks (JSON)"
              >
                <Upload size={18} />
              </button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={importSparks}
                accept=".json"
                className="hidden"
              />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest text-zinc-400 whitespace-nowrap">
              {ideas.length} Sparks
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {/* Tab Switcher */}
        <div className="flex items-center justify-center mb-12">
          <div className="bg-zinc-100 p-1 rounded-2xl flex items-center gap-1">
            <button
              onClick={() => setActiveTab('capture')}
              className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${
                activeTab === 'capture' 
                  ? 'bg-white text-black shadow-sm' 
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              Capture
            </button>
            <button
              onClick={() => setActiveTab('collection')}
              className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${
                activeTab === 'collection' 
                  ? 'bg-white text-black shadow-sm' 
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              Collection
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'capture' ? (
            <motion.section
              key="capture"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="mb-16"
            >
              <div className="text-center mb-12">
                <h2 className="text-4xl font-bold tracking-tight mb-4">What's on your mind?</h2>
                <p className="text-zinc-500">Capture text, paste images, or both. Your ideas, organized.</p>
              </div>
              <IdeaInput 
                ideas={ideas}
                onAdd={(idea) => {
                  addIdea(idea);
                  // Optional: switch to collection after adding? 
                  // Maybe not, let user stay in flow.
                }} 
              />
            </motion.section>
          ) : (
            <motion.section
              key="collection"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {/* Tag Cloud */}
              {uniqueTags.length > 0 && (
                <div className="mb-8 flex flex-wrap gap-2 justify-center max-w-2xl mx-auto">
                  {uniqueTags.map(tag => (
                    <button
                      key={tag}
                      onClick={() => {
                        if (searchQuery.toLowerCase() === tag.toLowerCase()) {
                          setSearchQuery('');
                        } else {
                          setSearchQuery(tag);
                        }
                        setCurrentPage(1);
                      }}
                      className={`px-3 py-1 rounded-full text-[10px] font-bold transition-all uppercase tracking-wider ${
                        searchQuery.toLowerCase() === tag.toLowerCase()
                          ? 'bg-black text-white shadow-md scale-105'
                          : 'bg-zinc-100 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-800'
                      }`}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between mb-8">
                <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                  <Filter size={14} />
                  Your Collection
                </h3>
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery('')}
                    className="text-xs font-medium text-zinc-500 hover:text-zinc-800"
                  >
                    Clear search
                  </button>
                )}
              </div>

              {paginatedIdeas.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
                    <AnimatePresence mode="popLayout">
                      {paginatedIdeas.map((idea) => (
                        <motion.div
                          key={idea.id}
                          layout
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          transition={{ duration: 0.2 }}
                        >
                          <IdeaCard 
                            idea={idea} 
                            onDelete={deleteIdea} 
                            onUpdate={updateIdea} 
                          />
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>

                  {/* Pagination Controls */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-center gap-2 pb-12">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setCurrentPage(1)}
                          disabled={currentPage === 1}
                          className="p-2 rounded-xl border border-black/5 bg-white text-zinc-500 hover:text-black hover:bg-zinc-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                          title="First Page"
                        >
                          <ChevronsLeft size={20} />
                        </button>
                        <button
                          onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                          disabled={currentPage === 1}
                          className="p-2 rounded-xl border border-black/5 bg-white text-zinc-500 hover:text-black hover:bg-zinc-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                          title="Previous Page"
                        >
                          <ChevronLeft size={20} />
                        </button>
                      </div>
                      
                      <div className="flex items-center gap-1">
                        {(() => {
                          const pages = [];
                          const maxVisible = 5;
                          let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
                          let end = Math.min(totalPages, start + maxVisible - 1);
                          
                          if (end - start + 1 < maxVisible) {
                            start = Math.max(1, end - maxVisible + 1);
                          }

                          for (let i = start; i <= end; i++) {
                            pages.push(
                              <button
                                key={i}
                                onClick={() => setCurrentPage(i)}
                                className={`w-10 h-10 rounded-xl text-sm font-bold transition-all ${
                                  currentPage === i
                                    ? 'bg-black text-white shadow-md'
                                    : 'text-zinc-500 hover:text-black hover:bg-zinc-100'
                                }`}
                              >
                                {i}
                              </button>
                            );
                          }
                          return pages;
                        })()}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                          disabled={currentPage === totalPages}
                          className="p-2 rounded-xl border border-black/5 bg-white text-zinc-500 hover:text-black hover:bg-zinc-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                          title="Next Page"
                        >
                          <ChevronRight size={20} />
                        </button>
                        <button
                          onClick={() => setCurrentPage(totalPages)}
                          disabled={currentPage === totalPages}
                          className="p-2 rounded-xl border border-black/5 bg-white text-zinc-500 hover:text-black hover:bg-zinc-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                          title="Last Page"
                        >
                          <ChevronsRight size={20} />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="py-24 text-center border-2 border-dashed border-zinc-200 rounded-3xl">
                  <div className="bg-zinc-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Lightbulb size={24} className="text-zinc-300" />
                  </div>
                  <p className="text-zinc-400 font-medium">
                    {searchQuery ? "No sparks match your search." : "No sparks yet. Start by adding one in the Capture tab!"}
                  </p>
                </div>
              )}
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* Import Status Notification */}
      <AnimatePresence>
        {importStatus && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50"
          >
            <div className={`px-6 py-3 rounded-2xl shadow-xl flex items-center gap-3 border ${
              importStatus.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-800' :
              importStatus.type === 'error' ? 'bg-red-50 border-red-100 text-red-800' :
              'bg-zinc-800 border-zinc-700 text-white'
            }`}>
              {importStatus.type === 'info' && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
              <span className="text-sm font-medium">{importStatus.message}</span>
              <button 
                onClick={() => setImportStatus(null)}
                className="ml-2 opacity-50 hover:opacity-100 transition-opacity"
              >
                ×
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Random Picker */}
      <RandomPicker 
        ideas={ideas} 
        onDelete={deleteIdea}
        onUpdate={updateIdea}
      />
    </div>
  );
}
