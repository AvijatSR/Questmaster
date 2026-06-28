import React, { useState } from 'react';
import { Task, Microstep } from '../types';
import { 
  Play, 
  Trash2, 
  Calendar, 
  AlertTriangle, 
  Clock, 
  Plus, 
  ArrowUp, 
  ArrowDown, 
  Image as ImageIcon,
  CheckCircle,
  CalendarCheck2
} from 'lucide-react';

interface TaskCardProps {
  task: Task;
  onToggleMicrostep: (taskId: string, microstepId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onStartSession: (task: Task) => void;
  onAddManualStep: (taskId: string, title: string, durationMinutes: number) => void;
  onRearrangeSteps: (taskId: string, steps: Microstep[]) => void;
  onSyncToGoogleCalendar: (task: Task) => void;
  isCalendarSynced: boolean;
  onUpdatePriority: (taskId: string, priority: number) => void;
  onDeleteMicrostep: (taskId: string, microstepId: string) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  onToggleMicrostep,
  onDeleteTask,
  onStartSession,
  onAddManualStep,
  onRearrangeSteps,
  onSyncToGoogleCalendar,
  isCalendarSynced,
  onUpdatePriority,
  onDeleteMicrostep,
}) => {
  const [newStepTitle, setNewStepTitle] = useState('');
  const [newStepDuration, setNewStepDuration] = useState(25);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [confirmDeleteStepId, setConfirmDeleteStepId] = useState<string | null>(null);

  const completedSteps = task.microsteps.filter((s) => s.completed).length;
  const totalSteps = task.microsteps.length;
  const progressPercent = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

  // Minecraft specific block styling
  const categoryThemes = {
    deadline: {
      border: 'border-red-600 bg-red-950/25',
      text: 'text-red-400',
      tag: '🔴 BOSS FIGHT (Deadline)',
      bg: 'bg-red-900/10'
    },
    short_term: {
      border: 'border-yellow-600 bg-yellow-950/15',
      text: 'text-yellow-400',
      tag: '🟡 MINING RUN (Short-Term)',
      bg: 'bg-yellow-900/10'
    },
    long_term: {
      border: 'border-emerald-600 bg-emerald-950/15',
      text: 'text-emerald-400',
      tag: '🟢 FARMING (Habit)',
      bg: 'bg-emerald-900/10'
    }
  };

  const activeTheme = categoryThemes[task.category];

  const handleCreateStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStepTitle.trim()) return;
    onAddManualStep(task.id, newStepTitle.trim(), Number(newStepDuration));
    setNewStepTitle('');
    setShowAddForm(false);
  };

  const moveStep = (index: number, direction: 'up' | 'down') => {
    const nextSteps = [...task.microsteps];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= nextSteps.length) return;
    
    // Swap
    const temp = nextSteps[index];
    nextSteps[index] = nextSteps[targetIndex];
    nextSteps[targetIndex] = temp;
    
    // Update indices sequences
    const reordered = nextSteps.map((s, idx) => ({ ...s, sequence: idx + 1 }));
    onRearrangeSteps(task.id, reordered);
  };

  return (
    <div
      id={`task-item-frame-${task.id}`}
      className={`relative flex flex-col justify-between border-4 border-slate-900 p-5 rounded-none bg-slate-900 shadow-[4px_4px_0px_0px_#1e293b] hover:shadow-[6px_6px_0px_0px_#1e293b] transition-all ${
        task.completed ? 'opacity-65' : ''
      }`}
    >
      {/* Visual Accent */}
      <div className={`absolute top-0 left-0 w-full h-1.5 ${task.category === 'deadline' ? 'bg-red-500' : task.category === 'short_term' ? 'bg-yellow-500' : 'bg-green-500'}`} />

      <div>
        {/* Top Header Row */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <span className={`text-[10px] font-pixel px-2 py-0.5 border-2 ${activeTheme.border} ${activeTheme.text} ${activeTheme.bg}`}>
            {activeTheme.tag}
          </span>
          <div className="flex items-center gap-1.5">
            {/* Priority Selector directly inside card */}
            <div className="flex items-center gap-1 bg-slate-950 px-2 py-0.5 border border-slate-800">
              <span className="text-[10px] font-pixel text-slate-400">LVL</span>
              <select
                id={`priority-lvl-select-${task.id}`}
                value={task.priority}
                onChange={(e) => onUpdatePriority(task.id, Number(e.target.value))}
                className="bg-transparent text-xs font-pixel text-yellow-400 border-none outline-none cursor-pointer"
                title="Change Quest Priority Level"
              >
                {[1,2,3,4,5,6,7,8,9,10].map(val => (
                  <option key={val} value={val} className="bg-slate-950 text-yellow-400">
                    {val}
                  </option>
                ))}
              </select>
            </div>

            {showConfirmDelete ? (
              <div className="flex items-center gap-1.5 bg-red-950/90 border-2 border-red-800 px-2 py-0.5 animate-pulse">
                <span className="text-[9px] font-pixel text-red-300">SLAY QUEST?</span>
                <button
                  onClick={() => {
                    onDeleteTask(task.id);
                    setShowConfirmDelete(false);
                  }}
                  className="bg-red-800 hover:bg-red-700 text-white font-pixel text-[8px] px-1.5 py-0.5 cursor-pointer border border-red-600"
                >
                  YES
                </button>
                <button
                  onClick={() => setShowConfirmDelete(false)}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-pixel text-[8px] px-1.5 py-0.5 cursor-pointer border border-slate-700"
                >
                  NO
                </button>
              </div>
            ) : (
              <button
                id={`delete-quest-btn-${task.id}`}
                onClick={() => setShowConfirmDelete(true)}
                className="text-slate-500 hover:text-red-500 hover:border-red-500 cursor-pointer p-0.5 border-2 border-transparent hover:border-slate-800"
                title="Delete task log"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Title and image */}
        <h3 className={`text-md font-pixel text-slate-100 tracking-wide mt-1 ${task.completed ? 'line-through text-slate-500' : ''}`}>
          {task.title}
        </h3>
        <p className="text-sm font-retro text-slate-400 mt-1 min-h-[1.5rem]">
          {task.description || 'No objectives specified.'}
        </p>

        {/* Reference Image Attachment slot styled like a Minecraft Map item */}
        {task.imageUrl && (
          <div className="my-2 p-1 bg-amber-900/20 border-2 border-slate-800 rounded-none relative">
            <div className="text-[9px] font-pixel text-yellow-500/80 mb-1 flex items-center gap-1">
              <ImageIcon className="w-3 h-3 text-yellow-400" />
              <span>QUEST MAP DETAILS:</span>
            </div>
            <img 
              src={task.imageUrl}
              alt="Quest diagram reference" 
              className="max-h-24 w-full object-cover border border-slate-700 hover:scale-105 transition-all" 
              referrerPolicy="no-referrer"
            />
          </div>
        )}

        {/* Game Stats Metas Grid */}
        <div className="grid grid-cols-2 gap-2 py-2.5 my-3 border-y-2 border-dashed border-slate-800 text-xs text-slate-400 font-retro">
          <div className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-yellow-500 shrink-0" />
            <div>
              <p className="text-[9px] font-pixel text-slate-500 uppercase tracking-tight">Focus Allocation</p>
              <p className="font-bold text-slate-300 font-pixel text-[10px]">{task.allocatedHoursPerDay || 1} Smelt Hr</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-emerald-500 shrink-0" />
            <div>
              <p className="text-[9px] font-pixel text-slate-500 uppercase tracking-tight">Bedtime Due</p>
              <p className="font-bold text-slate-300 font-pixel text-[10px]">
                {task.dueDate ? task.dueDate : 'Continuous'}
              </p>
            </div>
          </div>
        </div>

        {/* Advisor Custom warning */}
        {task.customAiNudge && (
          <div className="bg-slate-950 border-l-4 border-yellow-500 p-2.5 mb-3 text-xs text-yellow-300 flex items-start gap-2 font-retro leading-snug">
            <AlertTriangle className="w-4 h-4 text-yellow-500 shrink-0 mt-0.5 animate-pulse" />
            <span>{task.customAiNudge}</span>
          </div>
        )}

        {/* Microsteps Checklist */}
        <div className="space-y-2 mt-4">
          <div className="flex items-center justify-between mb-1">
            <h4 className="text-[9px] font-pixel text-slate-400 tracking-wider">Quest Blocks:</h4>
            <span className="text-[11px] font-retro text-yellow-400 font-medium">{completedSteps} / {totalSteps} mined</span>
          </div>

          {/* Minecraft XP style green progress bar */}
          <div className="w-full bg-slate-950 h-3 border-2 border-slate-800 overflow-hidden mb-3 p-[2px]">
            <div
              className="bg-emerald-500 h-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Microsteps list */}
          <div className="max-h-60 overflow-y-auto pr-1 space-y-1.5 custom-scrollbar">
            {task.microsteps.map((step, idx) => (
              <div
                key={step.id}
                className={`flex items-center justify-between p-2 border-2 text-xs transition-all ${
                  step.completed
                    ? 'bg-slate-950 border-slate-900 text-slate-500 line-through'
                    : 'bg-slate-850 border-slate-800 hover:border-slate-700 text-slate-200'
                }`}
              >
                <button
                  id={`step-toggle-${step.id}`}
                  type="button"
                  onClick={() => onToggleMicrostep(task.id, step.id)}
                  className="flex items-center gap-2 text-left flex-1 cursor-pointer"
                >
                  <CheckCircle
                    className={`w-4 h-4 shrink-0 ${
                      step.completed ? 'text-emerald-500 fill-emerald-950/40' : 'text-slate-600'
                    }`}
                  />
                  <span className="font-retro">{step.title}</span>
                </button>
                
                <div className="flex items-center gap-1 pl-2">
                  <span className="text-[10px] font-retro text-slate-400 mr-1">{step.durationMinutes}m</span>
                  {/* Step Rearrangers */}
                  <button
                    onClick={() => moveStep(idx, 'up')}
                    disabled={idx === 0}
                    className="disabled:opacity-20 text-slate-400 hover:text-white p-0.5 cursor-pointer"
                    title="Move Step Up"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => moveStep(idx, 'down')}
                    disabled={idx === task.microsteps.length - 1}
                    className="disabled:opacity-20 text-slate-400 hover:text-white p-0.5 cursor-pointer"
                    title="Move Step Down"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                  {/* Step Deleter */}
                  {confirmDeleteStepId === step.id ? (
                    <div className="flex items-center gap-1 bg-red-950/90 border border-red-800/80 px-1 py-0.5 ml-1 animate-pulse">
                      <span className="text-[8px] font-pixel text-red-300">VANQUISH?</span>
                      <button
                        onClick={() => {
                          onDeleteMicrostep(task.id, step.id);
                          setConfirmDeleteStepId(null);
                        }}
                        className="bg-red-800 hover:bg-red-700 text-white font-pixel text-[8px] px-1 cursor-pointer"
                      >
                        Y
                      </button>
                      <button
                        onClick={() => setConfirmDeleteStepId(null)}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-pixel text-[8px] px-1 cursor-pointer"
                      >
                        N
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmDeleteStepId(step.id)}
                      className="text-slate-500 hover:text-red-500 p-0.5 cursor-pointer ml-1"
                      title="Vanquish microstep"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            ))}

            {/* Manual Step Addition Form directly inline */}
            {showAddForm ? (
              <form onSubmit={handleCreateStep} className="bg-slate-950 p-2.5 border-2 border-yellow-600 mt-2 space-y-2">
                <input
                  type="text"
                  placeholder="Task Step Title (e.g., Read page 5)..."
                  value={newStepTitle}
                  onChange={(e) => setNewStepTitle(e.target.value)}
                  className="w-full text-xs font-retro bg-slate-900 text-white outline-none border border-slate-700 px-2 py-1"
                  autoFocus
                />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] font-pixel text-slate-400">TIME:</span>
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={newStepDuration}
                      onChange={(e) => setNewStepDuration(Number(e.target.value))}
                      className="w-14 text-xs font-retro bg-slate-900 text-white border border-slate-700 px-1 text-center"
                    />
                    <span className="text-[10px] font-retro text-slate-400">m</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="bg-slate-800 hover:bg-slate-700 text-white text-[9px] font-pixel px-2 py-1"
                    >
                      CANCEL
                    </button>
                    <button
                      type="submit"
                      className="bg-yellow-500 hover:bg-yellow-400 text-slate-950 text-[9px] font-pixel px-2 py-1"
                    >
                      ADD
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <button
                id={`add-step-btn-${task.id}`}
                onClick={() => setShowAddForm(true)}
                className="w-full border-2 border-dashed border-slate-700 hover:border-slate-500 py-1.5 text-slate-400 hover:text-slate-200 text-center font-pixel text-[10px] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Forge Custom Step
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Footer item control buttons */}
      <div className="mt-5 pt-3 border-t-2 border-dashed border-slate-800 flex items-center justify-between gap-2">
        {/* Sync Google Calendar Action button */}
        <button
          onClick={() => onSyncToGoogleCalendar(task)}
          className={`text-[9px] font-pixel text-center px-2 py-2 flex items-center justify-center gap-1 transition-all cursor-pointer ${
            isCalendarSynced
              ? 'bg-slate-950 border border-slate-800 text-slate-500'
              : 'bg-slate-800 border-2 border-slate-700 text-emerald-400 hover:bg-slate-700 hover:text-emerald-300'
          }`}
          title="Export this deadline or long-term quest to your real Google Calendar!"
        >
          <CalendarCheck2 className="w-3.5 h-3.5" />
          {isCalendarSynced ? 'Synced 🏰' : 'Craft Cal'}
        </button>

        <button
          id={`focus-session-${task.id}`}
          onClick={() => onStartSession(task)}
          disabled={task.completed}
          className="flex-1 bg-yellow-500 text-slate-950 border-2 border-yellow-600 hover:bg-yellow-400 font-pixel text-[10px] py-2 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
        >
          <Play className="w-3 h-3 fill-current" />
          START QUEST
        </button>
      </div>
    </div>
  );
};
