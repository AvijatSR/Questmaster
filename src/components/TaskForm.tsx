import React, { useState, useRef } from 'react';
import { TaskCategory } from '../types';
import { Sparkles, HelpCircle, Hammer, Image as ImageIcon, Swords, BookOpen, Sun } from 'lucide-react';

interface TaskFormProps {
  onAddTask: (taskData: {
    title: string;
    description: string;
    category: TaskCategory;
    dueDate?: string;
    estimatedHours: number;
    imageUrl?: string;
  }) => void;
  isSubmitting: boolean;
}

export const TaskForm: React.FC<TaskFormProps> = ({ onAddTask, isSubmitting }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TaskCategory>('deadline');
  const [dueDate, setDueDate] = useState('');
  const [estimatedHours, setEstimatedHours] = useState(3);
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Thy quest must bear an alliance title, traveler!');
      return;
    }

    if (category === 'deadline' && !dueDate) {
      setError('A true deadline quest demands a sunset calendar due date!');
      return;
    }

    onAddTask({
      title: title.trim(),
      description: description.trim(),
      category,
      dueDate: category === 'deadline' ? dueDate : undefined,
      estimatedHours: Number(estimatedHours),
      imageUrl: imageUrl || imagePreview || undefined
    });

    // Reset
    setTitle('');
    setDescription('');
    setDueDate('');
    setEstimatedHours(3);
    setImageUrl('');
    setImagePreview(null);
  };

  // Image upload mock handler (combines Drag & Drop + Click to upload)
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <form
      id="minecraft-quest-form"
      onSubmit={handleSubmit}
      className="bg-slate-800 border-4 border-slate-900 rounded-none p-6 shadow-[8px_8px_0px_0px_#1e293b] space-y-4"
    >
      {/* Title Header */}
      <div className="flex items-center gap-3 pb-3 border-b-4 border-dashed border-slate-700">
        <div className="p-2 bg-yellow-500 border-2 border-yellow-600 text-slate-900 rounded-none">
          <Hammer className="w-5 h-5 animate-bounce" />
        </div>
        <div>
          <h2 className="text-sm font-pixel text-yellow-400 tracking-wider">CRAFT NEW QUEST</h2>
          <p className="text-xs font-retro text-slate-400">Smelt details and let the Questmaster balance priorities</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-900/80 border-2 border-red-700 text-red-100 p-3 rounded-none text-xs flex items-center gap-2 font-retro">
          <span>❌ {error}</span>
        </div>
      )}

      {/* Quest Title */}
      <div className="space-y-1">
        <label htmlFor="task-title" className="text-xs font-pixel text-slate-300 block">
          Quest Name:
        </label>
        <input
          id="task-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., Slay Obsidian Chemistry homework..."
          className="w-full text-sm font-retro border-4 border-slate-900 bg-slate-950 text-slate-100 outline-none focus:border-yellow-500 rounded-none px-4 py-2"
        />
      </div>

      {/* Description */}
      <div className="space-y-1">
        <label htmlFor="task-description" className="text-xs font-pixel text-slate-300 block">
          Quest Details / Objectives:
        </label>
        <textarea
          id="task-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What raw materials must be forged? Specify parameters..."
          rows={2}
          className="w-full text-sm font-retro border-4 border-slate-900 bg-slate-950 text-slate-100 outline-none focus:border-yellow-500 rounded-none px-4 py-2 resize-none"
        />
      </div>

      {/* Category Icons */}
      <div className="space-y-1.5">
        <label className="text-xs font-pixel text-slate-300 block">
          Quest Tier Category:
        </label>
        <div id="quest-tier-selectors" className="grid grid-cols-3 gap-3">
          {/* Option 1: Deadline */}
          <button
            id="cat-deadline-btn"
            type="button"
            onClick={() => {
              setCategory('deadline');
              setError('');
            }}
            className={`flex flex-col items-center justify-between p-3 border-4 transition-all cursor-pointer ${
              category === 'deadline'
                ? 'bg-red-900/60 border-red-500 text-red-200'
                : 'bg-slate-900 border-slate-950 text-slate-400 hover:border-slate-700'
            }`}
          >
            <Swords className="w-5 h-5 text-red-400" />
            <span className="text-xs font-pixel text-[10px] mt-2">BOSS FIGHT</span>
            <span className="text-[10px] font-retro text-slate-400 mt-1">Deadlines</span>
          </button>

          {/* Option 2: Short term */}
          <button
            id="cat-short-term-btn"
            type="button"
            onClick={() => {
              setCategory('short_term');
              setError('');
            }}
            className={`flex flex-col items-center justify-between p-3 border-4 transition-all cursor-pointer ${
              category === 'short_term'
                ? 'bg-yellow-900/40 border-yellow-500 text-yellow-200'
                : 'bg-slate-900 border-slate-950 text-slate-400 hover:border-slate-700'
            }`}
          >
            <BookOpen className="w-5 h-5 text-yellow-400" />
            <span className="text-xs font-pixel text-[10px] mt-2">MINING RUN</span>
            <span className="text-[10px] font-retro text-slate-400 mt-1">Short-Term</span>
          </button>

          {/* Option 3: Long term */}
          <button
            id="cat-long-term-btn"
            type="button"
            onClick={() => {
              setCategory('long_term');
              setError('');
            }}
            className={`flex flex-col items-center justify-between p-3 border-4 transition-all cursor-pointer ${
              category === 'long_term'
                ? 'bg-emerald-900/40 border-emerald-500 text-emerald-200'
                : 'bg-slate-900 border-slate-950 text-slate-400 hover:border-slate-700'
            }`}
          >
            <Sun className="w-5 h-5 text-emerald-400" />
            <span className="text-xs font-pixel text-[10px] mt-2">FARMING</span>
            <span className="text-[10px] font-retro text-slate-400 mt-1">Continuous</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Estimated Hours */}
        <div className="space-y-1">
          <label htmlFor="task-est-hours" className="text-xs font-pixel text-slate-300 block">
            Est. Hours:
          </label>
          <input
            id="task-est-hours"
            type="number"
            min={1}
            max={100}
            value={estimatedHours}
            onChange={(e) => setEstimatedHours(Number(e.target.value))}
            className="w-full text-sm font-retro border-4 border-slate-900 bg-slate-950 text-slate-100 outline-none focus:border-yellow-500 rounded-none px-4 py-2"
          />
        </div>

        {/* Target Due (Deadlines only) */}
        <div className={`space-y-1 ${category !== 'deadline' ? 'opacity-30 pointer-events-none' : ''}`}>
          <label htmlFor="task-due" className="text-xs font-pixel text-slate-300 block">
            Target Due:
          </label>
          <input
            id="task-due"
            type="date"
            value={dueDate}
            disabled={category !== 'deadline'}
            onChange={(e) => {
              setDueDate(e.target.value);
              setError('');
            }}
            className="w-full text-sm font-retro border-4 border-slate-900 bg-slate-950 text-slate-100 outline-none focus:border-yellow-500 rounded-none px-4 py-2"
          />
        </div>
      </div>

      {/* Multimedia Drag and Drop Attachment or Image URL */}
      <div className="space-y-2">
        <label className="text-xs font-pixel text-slate-300 block">
          Quest Attachment (Map, Sketch, Screenshot URL):
        </label>
        
        <input
          type="text"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder="Paste Screenshot or Reference Image URL..."
          className="w-full text-sm font-retro border-4 border-slate-900 bg-slate-950 text-slate-100 outline-none focus:border-yellow-500 rounded-none px-4 py-2"
        />

        {/* Drag and Drop Region */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-4 border-dashed rounded-none p-4 text-center cursor-pointer transition-colors ${
            dragOver ? 'border-yellow-400 bg-slate-900/90' : 'border-slate-700 bg-slate-900/50 hover:bg-slate-900'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />
          <div className="flex flex-col items-center justify-center space-y-1">
            <ImageIcon className="w-6 h-6 text-slate-400" />
            <span className="text-xs font-pixel text-[9px] text-slate-400">DRAG & DROP SCREENSHOT</span>
            <span className="text-[11px] font-retro text-slate-500">or click to choose image</span>
          </div>
        </div>

        {imagePreview && (
          <div className="relative mt-2 border-4 border-slate-950 bg-slate-900 p-2">
            <p className="text-[10px] font-pixel text-yellow-400 mb-1">Attached Map Material:</p>
            <img src={imagePreview} alt="Quest reference" className="max-h-28 object-contain rounded-none mx-auto" referrerpolicy="no-referrer" />
            <button
              type="button"
              onClick={() => setImagePreview(null)}
              className="absolute top-2 right-2 bg-red-600 border border-red-700 text-white font-pixel text-[8px] px-1 py-0.5"
            >
              CLEAR
            </button>
          </div>
        )}
      </div>

      {/* Craft Button */}
      <button
        id="submit-task"
        type="submit"
        disabled={isSubmitting}
        className="w-full bg-yellow-500 text-slate-950 border-4 border-yellow-600 hover:bg-yellow-400 shadow-[4px_4px_0_0_#9a3412] disabled:opacity-50 transition-all py-3 font-pixel text-xs rounded-none cursor-pointer flex items-center justify-center gap-2 "
      >
        {isSubmitting ? (
          <>
            <span className="animate-spin text-lg">⏳</span>
            CRAFTING EXP MICROSTEPS...
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4 fill-current animate-pulse" />
            CRAFT QUEST LOG
          </>
        )}
      </button>
    </form>
  );
};
