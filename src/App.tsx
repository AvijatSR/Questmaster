import React, { useState, useEffect, useRef } from 'react';
import { 
  Task, 
  TaskCategory, 
  Microstep, 
  SessionLog, 
  SleepLog, 
  StreakState, 
  WorkMode,
  PersonalizedRouteResponse 
} from './types';
import { TaskCard } from './components/TaskCard';
import { TaskForm } from './components/TaskForm';
import { 
  googleSignIn, 
  googleSignOut, 
  initAuth, 
  syncTaskToGoogleCalendar,
  getCachedToken 
} from './lib/googleCalendar';
import {
  initFirebase,
  loginWithGoogle,
  logoutUser,
  saveUserData,
  loadUserData
} from './lib/firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { 
  Sparkles, 
  Calendar, 
  Clock, 
  Volume2, 
  VolumeX, 
  Play, 
  RotateCcw, 
  Plus, 
  Moon, 
  TrendingUp, 
  AlertTriangle, 
  ShieldAlert, 
  Compass, 
  Heart, 
  Mic, 
  MicOff, 
  User as UserIcon,
  Sun,
  X,
  RefreshCw,
  Eye,
  Settings
} from 'lucide-react';

// Web Audio API Retro sound chimes mimicking actual Minecraft block placements, level-ups, and damage clicks
const playMcSound = (type: 'levelup' | 'hit' | 'block' | 'explosion' | 'click' | 'calm') => {
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;

    if (type === 'levelup') {
      // Arpeggiating sweeping high chime (Minecraft Exp Sound)
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(554.37, now + 0.08);
      osc.frequency.setValueAtTime(659.25, now + 0.16);
      osc.frequency.setValueAtTime(880, now + 0.24);
      osc.frequency.setValueAtTime(1046.50, now + 0.32);
      osc.frequency.setValueAtTime(1318.51, now + 0.40);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.start(now);
      osc.stop(now + 0.6);
    } else if (type === 'hit') {
      // Classic vintage Minecraft grunt "Oof" noise
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.15);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (type === 'block') {
      // Low square step
      osc.type = 'square';
      osc.frequency.setValueAtTime(150, now);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'explosion') {
      // Distraction blast noise
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(30, now + 0.4);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (type === 'click') {
      // Sharp stick snap
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(2000, now);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === 'calm') {
      // Serene soft chime
      osc.type = 'sine';
      osc.frequency.setValueAtTime(329.63, now); // E4
      osc.frequency.setValueAtTime(392.00, now + 0.15); // G4
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.7);
      osc.start(now);
      osc.stop(now + 0.7);
    }
  } catch (err) {
    console.warn('Web Audio failure', err);
  }
};

const DEFAULT_QUESTS: Task[] = [
  {
    id: 'q1',
    title: 'Slaughter Chemistry Term Paper',
    description: 'Establish stoichiometry models and gather charcoal references.',
    category: 'deadline',
    dueDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
    estimatedHours: 5,
    allocatedHoursPerDay: 3.5,
    priority: 9,
    completed: false,
    createdAt: new Date().toISOString(),
    customAiNudge: 'Thy Boss Fight paper is due in 48 hours, Steve! Mine this block or face severe phantoms tonight!',
    microsteps: [
      { id: 'm1', title: 'Equip paper sources and templates', completed: true, durationMinutes: 15, sequence: 1 },
      { id: 'm2', title: 'Smelt stoichiometric introduction formulas', completed: false, durationMinutes: 45, sequence: 2 },
      { id: 'm3', title: 'Draft obsidian analytics diagram structures', completed: false, durationMinutes: 30, sequence: 3 },
      { id: 'm4', title: 'Polish index vocabulary lists', completed: false, durationMinutes: 20, sequence: 4 }
    ]
  },
  {
    id: 'q2',
    title: 'Mine 10 Spanish Vocabulary scrolls',
    description: 'Learn language symbols to maintain high focus grades.',
    category: 'short_term',
    estimatedHours: 2,
    allocatedHoursPerDay: 1.2,
    priority: 6,
    completed: false,
    createdAt: new Date().toISOString(),
    customAiNudge: 'Daily training yields netherite focus! Spend some short intervals here.',
    microsteps: [
      { id: 'm5', title: 'Review 15 flashcards in Nether Portal deck', completed: true, durationMinutes: 15, sequence: 1 },
      { id: 'm6', title: 'Record speech translations manually', completed: false, durationMinutes: 15, sequence: 2 }
    ]
  }
];

export default function App() {
  // App states
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem('questmaster_quests');
    return saved ? JSON.parse(saved) : DEFAULT_QUESTS;
  });

  const [workMode, setWorkMode] = useState<WorkMode>('survival');
  const [avatarHealth, setAvatarHealth] = useState<number>(3); // 3 hearts
  const [userScore, setUserScore] = useState<number>(100);

  // Authenticated Google state
  const [googleUser, setGoogleUser] = useState<any>(null);
  const [googleAccessToken, setGoogleAccessToken] = useState<string | null>(null);
  const [syncedEventIds, setSyncedEventIds] = useState<Record<string, boolean>>({});

  // Active microstep / focus timers
  const [activeTask, setActiveTask] = useState<Task | null>(null);
  const [sessionMinutes, setSessionMinutes] = useState(25);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [sessionRunning, setSessionRunning] = useState(false);
  const [currentSessionType, setCurrentSessionType] = useState<'work' | 'break'>('work');
  const [selectedSpeed, setSelectedSpeed] = useState<number>(6); // Focus capacity hours allocation slider

  // Sleep and metrics logs
  const [sleepHours, setSleepHours] = useState(8);
  const [sleepQuality, setSleepQuality] = useState(4);
  const [sleepLogs, setSleepLogs] = useState<SleepLog[]>(() => {
    const saved = localStorage.getItem('questmaster_sleep_logs');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [streak, setStreak] = useState<StreakState>(() => {
    const saved = localStorage.getItem('questmaster_streak');
    return saved ? JSON.parse(saved) : {
      streakCount: 3,
      consistencyIndex: 82,
      history: [
        { date: '2026-06-20', score: 80, sessionsCompleted: 2, avgFocus: 4 },
        { date: '2026-06-21', score: 85, sessionsCompleted: 3, avgFocus: 4.5 }
      ]
    };
  });

  // Simulated notifications popups
  const [notifications, setNotifications] = useState<{id: string; text: string}[]>([]);
  const [distractionOverlay, setDistractionOverlay] = useState<string | null>(null);

  // Voice Guidance Settings
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [speechDictating, setSpeechDictating] = useState(false);
  const [questmasterChirp, setQuestmasterChirp] = useState('Welcome back, Steve. Ready to mine thy quest checklist?');
  const [chirpMood, setChirpMood] = useState<'cheerful' | 'urgent' | 'soothing' | 'mindful'>('cheerful');

  // AI Route suggestion panel
  const [routePlan, setRoutePlan] = useState<PersonalizedRouteResponse | null>(null);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [loadingPriorities, setLoadingPriorities] = useState(false);

  // Modal logs review
  const [showLogModal, setShowLogModal] = useState(false);
  const [logQuality, setLogQuality] = useState(5);
  const [logFocus, setLogFocus] = useState(5);
  const [logNotes, setLogNotes] = useState('');

  // Firebase states
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [firebaseLoading, setFirebaseLoading] = useState<boolean>(true);
  const [isFirebaseConfigured, setIsFirebaseConfigured] = useState<boolean>(false);
  const [confirmCalendarTask, setConfirmCalendarTask] = useState<Task | null>(null);

  // Python native companion state
  const [localAgentAlerts, setLocalAgentAlerts] = useState<any[]>([]);
  const [isPythonConnected, setIsPythonConnected] = useState<boolean>(false);
  const processedAlertIdsRef = useRef<Set<string>>(new Set());
  const firstPollDoneRef = useRef<boolean>(false);

  // Google Fit API Integration states
  const [googleFitConnected, setGoogleFitConnected] = useState(false);
  const [googleFitConfigured, setGoogleFitConfigured] = useState(false);
  const [googleFitLoading, setGoogleFitLoading] = useState(false);

  // Configurable App Blocker states
  const [blocklist, setBlocklist] = useState<string[]>(["discord", "steam", "riotclient", "epicgames", "chrome", "firefox", "spotify"]);
  const [newBlockApp, setNewBlockApp] = useState("");

  const handleGoogleFitSync = async () => {
    setGoogleFitLoading(true);
    try {
      const res = await fetch("/api/auth/google-fit/url");
      const data = await res.json();
      if (data.url) {
        const width = 500;
        const height = 600;
        const left = window.screen.width / 2 - width / 2;
        const top = window.screen.height / 2 - height / 2;
        const popup = window.open(
          data.url,
          "Google Fit OAuth Sync",
          `width=${width},height=${height},left=${left},top=${top}`
        );

        const handleMessage = async (event: MessageEvent) => {
          if (event.data?.type === "GOOGLE_FIT_AUTH_SUCCESS") {
            setGoogleFitConnected(true);
            setNotifications(prev => [
              ...prev,
              { id: "fit-" + Date.now(), text: "⚡ [GOOGLE FIT] Sleep coupling established successfully!" }
            ]);
            window.removeEventListener("message", handleMessage);
            handlePullSleepLogs();
          }
        };
        window.addEventListener("message", handleMessage);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setGoogleFitLoading(false);
    }
  };

  const handlePullSleepLogs = async () => {
    setGoogleFitLoading(true);
    try {
      const res = await fetch("/api/google-fit/sleep-logs");
      const data = await res.json();
      if (data.logs) {
        setSleepLogs(data.logs);
        localStorage.setItem("questmaster_sleep_logs", JSON.stringify(data.logs));
        setNotifications(prev => [
          ...prev,
          { id: "fit-pull-" + Date.now(), text: "⚡ [GOOGLE FIT] Refreshed sleep and health records securely!" }
        ]);
      }
    } catch (err: any) {
      setNotifications(prev => [
        ...prev,
        { id: "fit-pull-err-" + Date.now(), text: `❌ Google Fit Pull failed: ${err.message}` }
      ]);
    } finally {
      setGoogleFitLoading(false);
    }
  };

  const checkGoogleFitStatus = async () => {
    try {
      const res = await fetch("/api/auth/google-fit/status");
      const data = await res.json();
      setGoogleFitConnected(data.connected);
      setGoogleFitConfigured(data.configured);
    } catch (e) {
      // Safe check
    }
  };

  useEffect(() => {
    checkGoogleFitStatus();
  }, []);

  // Firebase Initializer and State Synchronizer
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    const setup = async () => {
      const providers = await initFirebase();
      if (!providers) {
        setIsFirebaseConfigured(false);
        setFirebaseLoading(false);
        return;
      }
      setIsFirebaseConfigured(true);

      unsubscribe = onAuthStateChanged(providers.auth, async (user) => {
        setFirebaseUser(user);
        if (user) {
          setFirebaseLoading(true);
          try {
            const data = await loadUserData(user.uid);
            if (data) {
              // We have remote user data! Overwrite or merge
              if (data.tasks) setTasks(data.tasks);
              if (data.workMode) setWorkMode(data.workMode);
              if (data.avatarHealth !== undefined) setAvatarHealth(data.avatarHealth);
              if (data.userScore !== undefined) setUserScore(data.userScore);
              if (data.streak) setStreak(data.streak);
              if (data.sleepLogs) setSleepLogs(data.sleepLogs);
              if (data.blocklist) setBlocklist(data.blocklist);
              setNotifications(prev => [
                ...prev,
                { id: "fb-load-" + Date.now(), text: "🔥 [FIREBASE] Sync complete! Thy quests and gear are synchronized from the cloud database!" }
              ]);
            } else {
              // First time user! Initial save of local state to cloud
              await saveUserData(user.uid, {
                tasks,
                workMode,
                avatarHealth,
                userScore,
                streak,
                sleepLogs,
                blocklist
              });
              setNotifications(prev => [
                ...prev,
                { id: "fb-first-save-" + Date.now(), text: "🔥 [FIREBASE] Connected! Started thy cloud database log." }
              ]);
            }
          } catch (err) {
            console.error(err);
          } finally {
            setFirebaseLoading(false);
          }
        } else {
          setFirebaseLoading(false);
        }
      });
    };

    setup();
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Background state autosave to Firebase on state mutations
  useEffect(() => {
    if (!firebaseUser || firebaseLoading) return;
    const saveToCloud = async () => {
      await saveUserData(firebaseUser.uid, {
        tasks,
        workMode,
        avatarHealth,
        userScore,
        streak,
        sleepLogs,
        blocklist
      });
    };
    saveToCloud();
  }, [tasks, workMode, avatarHealth, userScore, streak, sleepLogs, blocklist, firebaseUser, firebaseLoading]);

  const handleFirebaseLogin = async () => {
    try {
      setFirebaseLoading(true);
      const user = await loginWithGoogle();
      if (user) {
        playMcSound('levelup');
      }
    } catch (err: any) {
      setNotifications(prev => [
        ...prev,
        { id: "fb-login-err-" + Date.now(), text: `❌ Login failed: ${err.message}` }
      ]);
    } finally {
      setFirebaseLoading(false);
    }
  };

  const handleFirebaseLogout = async () => {
    try {
      await logoutUser();
      playMcSound('hit');
      setNotifications(prev => [
        ...prev,
        { id: "fb-logout-" + Date.now(), text: "🚪 [FIREBASE] Signed out of cloud database." }
      ]);
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleAddBlocklistApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBlockApp.trim()) return;
    const cleanApp = newBlockApp.trim().toLowerCase();
    if (blocklist.includes(cleanApp)) return;

    try {
      const res = await fetch("/api/agent/blocklist/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appName: cleanApp })
      });
      const data = await res.json();
      if (data.success) {
        setBlocklist(data.blocklist);
        setNewBlockApp("");
        playMcSound("click");
      }
    } catch (err) {
      console.error("Blocklist add fail", err);
    }
  };

  const handleRemoveBlocklistApp = async (app: string) => {
    try {
      const res = await fetch("/api/agent/blocklist/remove", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appName: app })
      });
      const data = await res.json();
      if (data.success) {
        setBlocklist(data.blocklist);
        playMcSound("hit");
      }
    } catch (err) {
      console.error("Blocklist remove fail", err);
    }
  };

  // Helper to handle and process any incoming alerts safely
  const processIncomingAlerts = (alerts: any[]) => {
    if (!alerts || alerts.length === 0) {
      firstPollDoneRef.current = true;
      return;
    }

    // On startup/first load, populate existing alert IDs so we don't retroactively penalize past sessions
    if (!firstPollDoneRef.current) {
      alerts.forEach((alert: any) => {
        if (alert && alert.id) {
          processedAlertIdsRef.current.add(alert.id);
        }
      });
      firstPollDoneRef.current = true;
      return;
    }

    let newlyBlocked = false;
    let blockedApps: string[] = [];

    // Check for any unseen alert IDs
    alerts.forEach((alert: any) => {
      if (alert && alert.id && !processedAlertIdsRef.current.has(alert.id)) {
        processedAlertIdsRef.current.add(alert.id);
        newlyBlocked = true;
        blockedApps.push(alert.appName || "Restricted App");
      }
    });

    if (newlyBlocked) {
      playMcSound('hit');
      setAvatarHealth(prev => Math.max(0, prev - blockedApps.length));
      blockedApps.forEach(appName => {
        setNotifications(prev => [
          ...prev,
          {
            id: 'agent-block-' + Date.now() + '-' + Math.random().toString(36).substring(4),
            text: `🚨 [NATIVE BLOCKED] Python Agent caught you opening ${appName}! Lost 1 heart.`
          }
        ]);
      });
    }
  };

  // 1. Bidirectional state push to Express backend
  useEffect(() => {
    const updateLocalAgentState = async () => {
      // Find if any incomplete boss fight/deadline is within 24 hours
      const urgentDeadlineTask = tasks.find(t => {
        if (t.completed || t.category !== 'deadline') return false;
        if (!t.dueDate) return false;
        const dueTime = new Date(t.dueDate).getTime();
        const nowTime = Date.now();
        const hrsRemaining = (dueTime - nowTime) / (1000 * 60 * 60);
        return hrsRemaining > -12 && hrsRemaining <= 24;
      });
      const isDeadlineNear = !!urgentDeadlineTask;
      const urgentDeadlineTitle = urgentDeadlineTask ? urgentDeadlineTask.title : "";

      try {
        await fetch("/api/agent/update", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            isFocusActive: sessionRunning,
            currentQuestTitle: activeTask ? activeTask.title : "Ready to mine quests",
            userHealth: avatarHealth,
            userXp: streak.streakCount * 12 + userScore,
            workMode: workMode,
            blocklist: blocklist,
            activeTasks: tasks.map(t => ({ id: t.id, title: t.title, completed: t.completed, priority: t.priority })),
            isDeadlineNear,
            urgentDeadlineTitle
          })
        });
      } catch (err) {
        // Safe check
      }
    };
    updateLocalAgentState();
  }, [sessionRunning, activeTask, avatarHealth, userScore, streak.streakCount, workMode, blocklist, tasks]);

  // 2. Poll Express for Python device-native reports & CLI tasks
  useEffect(() => {
    let active = true;
    const pollAgent = async () => {
      try {
        const res = await fetch("/api/agent/status");
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;

        setIsPythonConnected(true);
        if (data.recentAlerts) {
          setLocalAgentAlerts(data.recentAlerts);
          processIncomingAlerts(data.recentAlerts);
        }

        // Catch background workMode alterations (like Emergency Bypass triggers on Python HUD)
        if (data.workMode && data.workMode !== workMode) {
          setWorkMode(data.workMode);
          if (data.workMode === 'survival') {
            setSessionRunning(false);
          }
        }

        if (data.userHealth !== undefined && data.userHealth !== avatarHealth) {
          setAvatarHealth(data.userHealth);
        }

        // Process minor tasks forged on Python terminal CLI
        if (data.minorTasksCreated && data.minorTasksCreated.length > 0) {
          const newTasksFromAgent = data.minorTasksCreated.map((mt: any) => ({
            id: mt.id,
            title: mt.title,
            description: "Forged via local terminal agent command line",
            category: mt.category as TaskCategory,
            completed: false,
            difficulty: 'easy' as const,
            xpReward: 30,
            estimatedHours: 0.3,
            dueDate: new Date().toISOString().split('T')[0],
            subtasks: [],
            priority: 2,
            speechAudioUrl: ""
          }));

          setTasks(prev => {
            const combined = [...prev, ...newTasksFromAgent];
            localStorage.setItem('questmaster_quests', JSON.stringify(combined));
            return combined;
          });

          // Consume newly forged tasks
          fetch("/api/agent/minor-tasks/consume", { method: "POST" }).catch(() => {});

          playMcSound('levelup');
          setNotifications(prev => [
            ...prev,
            { id: 'cli-add-' + Date.now(), text: `⛏️ [TERMINAL QUEST] New minor quest forged: "${newTasksFromAgent[0].title}"!` }
          ]);
        }
      } catch (err) {
        if (active) setIsPythonConnected(false);
      }
    };

    const interval = setInterval(pollAgent, 4000);
    pollAgent();

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [workMode, avatarHealth]);

  // Heuristics Analytics: Automate Hardcore engage on deadline threshold
  useEffect(() => {
    const hasCloseDeadline = tasks.some(t => {
      if (t.completed || t.category !== 'deadline') return false;
      if (!t.dueDate) return false;
      const dueTime = new Date(t.dueDate).getTime();
      const nowTime = Date.now();
      const hrsRemaining = (dueTime - nowTime) / (1000 * 60 * 60);
      return hrsRemaining > -12 && hrsRemaining <= 36;
    });

    if (hasCloseDeadline && workMode !== 'hardcore' && workMode !== 'spectator') {
      setWorkMode('hardcore');
      playMcSound('explosion');
      setNotifications(prev => [
        ...prev,
        {
          id: 'heuristics-hardcore-' + Date.now(),
          text: "💀 [HEURISTICS] Close deadline spotted! Hardcore focus locks auto-engaged."
        }
      ]);
    }
  }, [tasks, workMode]);

  // Save to localStorage whenever quests or streak changes
  useEffect(() => {
    localStorage.setItem('questmaster_quests', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem('questmaster_sleep_logs', JSON.stringify(sleepLogs));
  }, [sleepLogs]);

  useEffect(() => {
    localStorage.setItem('questmaster_streak', JSON.stringify(streak));
  }, [streak]);

  // Auth initiation listener on mount
  useEffect(() => {
    initAuth(
      (user, token) => {
        setGoogleUser(user);
        setGoogleAccessToken(token);
        setNotifications(prev => [...prev, { id: String(Date.now()), text: `🏰 Logged in to Google as ${user.displayName}` }]);
      },
      () => {
        setGoogleUser(null);
        setGoogleAccessToken(null);
      }
    );
  }, []);

  // Set default countdown minutes depending on modes
  useEffect(() => {
    if (workMode === 'sleeping') {
      setSessionRunning(false);
      setQuestmasterChirp("🌙 You may now sleep. There are no procrastination phantoms nearby, traveler.");
      setChirpMood('soothing');
      playMcSound('calm');
      // Read bedtime state loud if sound enabled
      speakAloud("You may now sleep. There are no procrastination phantoms nearby.");
    } else if (workMode === 'spectator') {
      setSessionRunning(true);
      setSessionMinutes(5);
      setSessionSeconds(0);
      setCurrentSessionType('break');
      setQuestmasterChirp("🌿 Entering Spectator Mode. Go stretch thy legs, look out at green trees, stay away from the screen!");
      // TTS
      speakAloud("Entering Spectator Mode. Step away from your computer blocks.");
    } else if (activeTask) {
      // Retain active steps minutes
      const steps = activeTask.microsteps.find(s => !s.completed);
      if (steps) {
        setSessionMinutes(steps.durationMinutes);
      }
    }
  }, [workMode]);

  // Simulated notification timers (Every 45 seconds, Questmaster pops up an active warning reminder)
  useEffect(() => {
    const notifyTimer = setInterval(() => {
      const activeReminders = [
        "⏰ Quick Reminder: Keep thy sword clean and distraction screen locked!",
        "🔥 Protip: Completed quests unlock high-tier productivity Netherite!",
        "🌱 Gardening tip: Take five minutes of physical breathing to cool thy central processor.",
        "✨ Questmaster notice: Procrastination creepers are lurking nearby!",
        "⚠️ Hardcore mode warnings active: Quit focus sessions and take damage!"
      ];
      const randomText = activeReminders[Math.floor(Math.random() * activeReminders.length)];
      setNotifications(prev => [...prev, { id: `${Date.now()}-${Math.random()}`, text: randomText }]);
      playMcSound('click');
    }, 45000);

    return () => clearInterval(notifyTimer);
  }, []);

  // Main countdown timer ticker
  useEffect(() => {
    let timer: any = null;
    if (sessionRunning) {
      timer = setInterval(() => {
        if (sessionSeconds > 0) {
          setSessionSeconds(p => p - 1);
        } else {
          if (sessionMinutes > 0) {
            setSessionMinutes(p => p - 1);
            setSessionSeconds(59);
          } else {
            // Completed focus session!
            setSessionRunning(false);
            clearInterval(timer);
            playMcSound('levelup');
            if (currentSessionType === 'work') {
              setShowLogModal(true);
              // speak out
              speakAloud("Excellent farming! Focus quest block completed. Smelt thy performance review!");
            } else {
              // break over
              setCurrentSessionType('work');
              setWorkMode('survival');
              setQuestmasterChirp("Break expired! Equip thy tools, Steve! Back to mining!");
              speakAloud("Break block is over! Back to mining!");
            }
          }
        }
      }, 1000);
    } else {
      clearInterval(timer);
    }
    return () => clearInterval(timer);
  }, [sessionRunning, sessionMinutes, sessionSeconds, currentSessionType]);

  // Voice synthesis: Speaks a string out loud with browser SpeechSynthesis
  const speakAloud = (text: string) => {
    if (!soundEnabled) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.0;
      utter.pitch = 1.1;
      const voices = window.speechSynthesis.getVoices();
      // Try to find a classic English robotic voice if available
      const best = voices.find(v => v.lang.startsWith('en')) || voices[0];
      if (best) utter.voice = best;
      window.speechSynthesis.speak(utter);
    } catch (e) {
      console.warn("Speech synthesis error", e);
    }
  };

  // Voice Dictation: Uses webkitSpeechRecognition so they can input manually
  const startSpeechRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setNotifications(prev => [...prev, { id: String(Date.now()), text: "❌ Browser speech recognition not supported in thy vessel!" }]);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-US";

    setSpeechDictating(true);
    playMcSound('click');

    recognition.onresult = async (event: any) => {
      const speechToText = event.results[0][0].transcript;
      setSpeechDictating(false);
      setNotifications(prev => [...prev, { id: String(Date.now()), text: `👂 Heard: "${speechToText}"` }]);
      
      // Query OpenAI/Gemini speak endpoint
      try {
        const res = await fetch('/api/ai/speak', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userMessage: speechToText, lastAction: `Workmode: ${workMode}` })
        });
        const ans = await res.json();
        setQuestmasterChirp(ans.textPromise);
        setChirpMood(ans.chirpMood || 'cheerful');
        speakAloud(ans.textPromise);
      } catch (err) {
        setQuestmasterChirp("Tssss... Failed to reach the nether logic server. Keep focusing, Steve!");
      }
    };

    recognition.onerror = () => {
      setSpeechDictating(false);
    };

    recognition.onend = () => {
      setSpeechDictating(false);
    };

    recognition.start();
  };

  // Google OAuth flow
  const handleGoogleLogin = async () => {
    playMcSound('levelup');
    try {
      const res = await googleSignIn();
      if (res) {
        setGoogleUser(res.user);
        setGoogleAccessToken(res.accessToken);
        setNotifications(prev => [...prev, { id: String(Date.now()), text: "🏰 Authenticated Google account successfully. Crafting calendar ready!" }]);
      }
    } catch (e) {
      setNotifications(prev => [...prev, { id: String(Date.now()), text: "❌ Sign-in aborted or blocked by iframe constraint!" }]);
    }
  };

  const handleGoogleLogout = async () => {
    playMcSound('hit');
    await googleSignOut();
    setGoogleUser(null);
    setGoogleAccessToken(null);
  };

  // Sync a single quest to Google Calendar with user confirmation dialogue (Rule Mandated)
  const handleSyncToCalendar = (task: Task) => {
    if (!googleUser || !googleAccessToken) {
      // Trigger login prompt or notify
      setNotifications(prev => [...prev, { id: String(Date.now()), text: "⚠️ You must sign in to Google first using the button below!" }]);
      return;
    }
    setConfirmCalendarTask(task);
  };

  const executeSyncToCalendar = async () => {
    if (!confirmCalendarTask || !googleAccessToken) return;
    const task = confirmCalendarTask;
    setConfirmCalendarTask(null);

    playMcSound('click');
    setNotifications(prev => [...prev, { id: task.id, text: `🔄 Contacting Google Calendar for "${task.title}"...` }]);

    try {
      await syncTaskToGoogleCalendar(task, googleAccessToken);
      setSyncedEventIds(prev => ({ ...prev, [task.id]: true }));
      setNotifications(prev => [
        ...prev, 
        { id: task.id + '-done', text: `✨ Synced to calendar successfully! See thy agenda.` }
      ]);
      playMcSound('levelup');
    } catch (err: any) {
      setNotifications(prev => [...prev, { id: task.id + '-err', text: `❌ Calendar Sync failed: ${err.message}` }]);
    }
  };

  // Add Task manually or from AI response
  const handleAddTask = async (taskData: {
    title: string;
    description: string;
    category: TaskCategory;
    dueDate?: string;
    estimatedHours: number;
    imageUrl?: string;
  }) => {
    setLoadingPriorities(true);
    playMcSound('block');

    try {
      const res = await fetch('/api/ai/divide-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(taskData)
      });
      const data = await res.json();

      const newQuest: Task = {
        id: `q-${Date.now()}`,
        title: taskData.title,
        description: taskData.description,
        category: taskData.category,
        dueDate: taskData.dueDate,
        estimatedHours: taskData.estimatedHours,
        allocatedHoursPerDay: Math.round((taskData.estimatedHours / 4) * 10) / 10 || 1.0,
        priority: taskData.category === 'deadline' ? 9 : 4,
        microsteps: data.microsteps.map((item: any, idx: number) => ({
          id: `m-${Date.now()}-${idx}-${Math.random()}`,
          title: item.title,
          completed: false,
          durationMinutes: item.durationMinutes,
          sequence: idx + 1
        })),
        createdAt: new Date().toISOString(),
        completed: false,
        customAiNudge: data.strategyAdvice,
        imageUrl: taskData.imageUrl
      };

      setTasks(prev => {
        const next = [newQuest, ...prev];
        // Trigger sorting re-prioritization instantly
        triggerAIRePrioritization(next);
        return next;
      });

      setQuestmasterChirp("Splitted thy quest into small chunks of blocks. Mine them step by step!");
      speakAloud("Succeeded divided thy quest! Keep focus, Steve!");
    } catch (e) {
      // fallback block creation
      const defaultSteps: Microstep[] = [
        { id: `m-f-${Date.now()}-1`, title: 'Prepare raw cobblestones', completed: false, durationMinutes: 25, sequence: 1 },
        { id: `m-f-${Date.now()}-2`, title: 'Mine core resources', completed: false, durationMinutes: 45, sequence: 2 },
        { id: `m-f-${Date.now()}-3`, title: 'Store in inventory chest', completed: false, durationMinutes: 20, sequence: 3 },
      ];
      const newQuest: Task = {
        id: `q-fallback-${Date.now()}`,
        title: taskData.title,
        description: taskData.description,
        category: taskData.category,
        dueDate: taskData.dueDate,
        estimatedHours: taskData.estimatedHours,
        allocatedHoursPerDay: 1.0,
        priority: 5,
        completed: false,
        createdAt: new Date().toISOString(),
        customAiNudge: "Offline fallback mode in play. Mine properly!",
        microsteps: defaultSteps,
        imageUrl: taskData.imageUrl
      };
      setTasks(prev => [newQuest, ...prev]);
      setLoadingPriorities(false);
    }
  };

  // Sorter logic across tasks of the same categories
  const triggerAIRePrioritization = async (currentQuests: Task[]) => {
    try {
      const res = await fetch('/api/ai/prioritize-schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tasks: currentQuests,
          totalAvailableHours: selectedSpeed
        })
      });
      const feedback = await res.json();
      
      setTasks(prev => {
        return prev.map(task => {
          const matched = feedback.tasks?.find((f: any) => f.taskId === task.id);
          if (matched) {
            return {
              ...task,
              priority: matched.priority,
              allocatedHoursPerDay: matched.allocatedHoursPerDay,
              customAiNudge: matched.customAiNudge
            };
          }
          return task;
        }).sort((a,b) => b.priority - a.priority); // sort highest priority first
      });

      setQuestmasterChirp("Priority sorting optimized! Boss deadlines evaluated above casual habits.");
    } catch (err) {
      console.warn('Prioritize failed, offline sorting takes place');
    } finally {
      setLoadingPriorities(false);
    }
  };

  // Regulate step list manually or toggle completeness
  const handleToggleMicrostep = (taskId: string, stepId: string) => {
    playMcSound('click');
    setTasks(prev => prev.map(task => {
      if (task.id === taskId) {
        const updatedSteps = task.microsteps.map(s => {
          if (s.id === stepId) {
            return { ...s, completed: !s.completed };
          }
          return s;
        });
        const allDone = updatedSteps.length > 0 && updatedSteps.every(s => s.completed);
        return {
          ...task,
          microsteps: updatedSteps,
          completed: allDone
        };
      }
      return task;
    }));
  };

  const handleDeleteMicrostep = (taskId: string, stepId: string) => {
    playMcSound('hit');
    setTasks(prev => prev.map(task => {
      if (task.id === taskId) {
        const updatedSteps = task.microsteps.filter(s => s.id !== stepId);
        const resequenced = updatedSteps.map((s, idx) => ({ ...s, sequence: idx + 1 }));
        const allDone = resequenced.length > 0 && resequenced.every(s => s.completed);
        return {
          ...task,
          microsteps: resequenced,
          completed: allDone
        };
      }
      return task;
    }));
  };

  // Add a step manually to the cards directly
  const handleAddManualStep = (taskId: string, title: string, duration: number) => {
    playMcSound('block');
    setTasks(prev => prev.map(task => {
      if (task.id === taskId) {
        const newStep: Microstep = {
          id: `m-manual-${Date.now()}-${Math.random()}`,
          title,
          completed: false,
          durationMinutes: duration,
          sequence: task.microsteps.length + 1
        };
        return {
          ...task,
          microsteps: [...task.microsteps, newStep],
          completed: false
        };
      }
      return task;
    }));
  };

  // Re-arrange sequence list
  const handleRearrangeSteps = (taskId: string, nextSteps: Microstep[]) => {
    playMcSound('click');
    setTasks(prev => prev.map(task => {
      if (task.id === taskId) {
        return {
          ...task,
          microsteps: nextSteps
        };
      }
      return task;
    }));
  };

  // Dynamic priority updating directly from cards select dropdown
  const handleUpdatePriority = (taskId: string, newPriority: number) => {
    playMcSound('levelup');
    setTasks(prev => {
      const updated = prev.map(task => {
        if (task.id === taskId) {
          return { ...task, priority: newPriority };
        }
        return task;
      });
      // resort on change
      return updated.sort((a,b) => b.priority - a.priority);
    });
    setNotifications(prev => [...prev, { id: String(Date.now()), text: `🗡️ Manual priority levels altered!` }]);
  };

  // Force rebuild AI steps
  const handleRefreshMicrosteps = async (task: Task) => {
    playMcSound('click');
    setLoadingPriorities(true);
    try {
      const res = await fetch('/api/ai/divide-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(task)
      });
      const data = await res.json();
      setTasks(prev => prev.map(t => {
        if (t.id === task.id) {
          return {
            ...t,
            customAiNudge: data.strategyAdvice,
            microsteps: data.microsteps.map((item: any, idx: number) => ({
              id: `m-${Date.now()}-${idx}`,
              title: item.title,
              completed: false,
              durationMinutes: item.durationMinutes,
              sequence: idx + 1
            }))
          };
        }
        return t;
      }));
      setQuestmasterChirp("Quest microsteps reconstructed successfully!");
    } catch (e) {
      // Failed
    } finally {
      setLoadingPriorities(false);
    }
  };

  // Start Focus session
  const handleStartSession = (task: Task) => {
    // Hyper focus restriction check
    if (workMode === 'hardcore' && task.category !== 'deadline') {
      alert("🚫 Hardcore Mode restriction: You can only start BOSS FIGHT (deadline) quests inside hardcore mode!");
      return;
    }
    
    playMcSound('levelup');
    setActiveTask(task);
    
    // Pick first incomplete step
    const incomplete = task.microsteps.find(s => !s.completed);
    const m = incomplete ? incomplete.durationMinutes : 25;
    
    setSessionMinutes(m);
    setSessionSeconds(0);
    setCurrentSessionType('work');
    setSessionRunning(true);

    setQuestmasterChirp(`Beginning active session for "${task.title}". Focus thy pickaxe!`);
    speakAloud(`Ready, start mining quest steps for ${task.title}. Keep eye blocks away from distracting screens.`);
  };

  // End active work session prematurely
  const handleExitSessionPrematurely = () => {
    setSessionRunning(false);
    setActiveTask(null);

    if (workMode === 'hardcore') {
      // Steve takes damage in Hardcore mode!
      playMcSound('hit');
      setAvatarHealth(p => {
        const next = p - 1;
        if (next <= 0) {
          // You died screen
          speakAloud("You died! Procrastination phantoms defeated you.");
        } else {
          speakAloud("Ouch! You took slacking damage!");
        }
        return next;
      });
      setNotifications(prev => [...prev, { id: String(Date.now()), text: "💔 HARDCORE FAILURE: Slaking/Exiting active session took 1 heart damage!" }]);
    } else {
      playMcSound('hit');
      setNotifications(prev => [...prev, { id: String(Date.now()), text: "⚠️ Focus session canceled." }]);
    }
  };

  // Submit performance log after time is up
  const handleSaveSessionLog = () => {
    if (!activeTask) return;
    playMcSound('levelup');
    const todayStr = new Date().toISOString().split('T')[0];
    const computedScore = Math.round((logQuality * 10 + logFocus * 10) * 2.5); // Max 100

    // Complete the first pending step automatically
    const pendingStep = activeTask.microsteps.find(s => !s.completed);
    if (pendingStep) {
      handleToggleMicrostep(activeTask.id, pendingStep.id);
    }

    setStreak(prev => {
      let nextStreak = prev.streakCount;
      const isYesterday = prev.lastActiveDate === new Date(Date.now() - 86400000).toISOString().split('T')[0];
      const isToday = prev.lastActiveDate === todayStr;

      if (isYesterday) {
        nextStreak += 1;
      } else if (!isToday && prev.lastActiveDate) {
        nextStreak = 1; // broken
      }

      // Add score
      const newHistory = [...prev.history, { date: todayStr, score: computedScore, sessionsCompleted: 1, avgFocus: logFocus }];
      const avgConsistency = Math.round(newHistory.slice(-8).reduce((acc, c) => acc + c.score, 0) / Math.min(newHistory.length, 8));

      return {
        streakCount: nextStreak,
        lastActiveDate: todayStr,
        consistencyIndex: avgConsistency,
        history: newHistory
      };
    });

    setUserScore(p => Math.min(p + 15, 500)); // boost level points
    setShowLogModal(false);
    setActiveTask(null);

    // Prompt for Spectator screen block
    setWorkMode('spectator');
  };

  // Log sleep
  const handleAddSleepRecord = (e: React.FormEvent) => {
    e.preventDefault();
    playMcSound('calm');
    const todayStr = new Date().toISOString().split('T')[0];
    const newSleep: SleepLog = {
      id: `sl-${Date.now()}`,
      date: todayStr,
      quality: sleepQuality,
      hoursSlept: sleepHours,
      targetHours: 8
    };

    setSleepLogs(prev => [newSleep, ...prev.filter(l => l.date !== todayStr)]);
    setQuestmasterChirp(" Bedtime record cataloged! Sound sleep recharges thy daily health bar.");
    speakAloud("Sleep record recorded securely.");
  };

  // Fetch Questmaster Recommendations analysis using backend
  const fetchQuestmasterRoutes = async () => {
    setLoadingRoute(true);
    playMcSound('click');
    try {
      const res = await fetch('/api/ai/recommend-route', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          logs: streak.history,
          sleep: sleepLogs,
          consistencyIndex: streak.consistencyIndex,
          currentTasks: tasks
        })
      });
      const data = await res.json();
      setRoutePlan(data);
      playMcSound('levelup');
      setQuestmasterChirp("Thy customized farming path scrolls are fully smelted!");
      speakAloud("I have prepared your personalized quest route plan.");
    } catch (e) {
      setNotifications(prev => [...prev, { id: String(Date.now()), text: "❌ Failed connection to nether scroll logic." }]);
    } finally {
      setLoadingRoute(false);
    }
  };

  // Simulated app blocker distraction shield trigger (Rule requirement: simulated blocker)
  const handleTriggerSimulatedBlocker = (appName: string) => {
    playMcSound('explosion');
    setDistractionOverlay(appName);
    // loose health if in hardcore mode
    if (workMode === 'hardcore') {
      setNotifications(prev => [...prev, { id: String(Date.now()), text: `💔 Prohibited portal "${appName}" accessed. Lose 1 heart!` }]);
      setAvatarHealth(h => Math.max(h - 1, 0));
    }
  };

  // Heuristic Watcher Calculations
  const averageSleep = sleepLogs.length > 0 
    ? (sleepLogs.reduce((sum, log) => sum + log.hoursSlept, 0) / sleepLogs.length).toFixed(1)
    : "8.0";

  const distractionRate = localAgentAlerts.length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-3 sm:p-6 relative overflow-hidden crt-scanlines selection:bg-yellow-500 selection:text-slate-950 selection:rounded-none">
      
      {/* YOU DIED OVERLAY (Minecraft styled death screen) */}
      {avatarHealth <= 0 && (
        <div className="fixed inset-0 bg-red-950/95 z-50 flex flex-col items-center justify-center space-y-6 animate-fade-in p-4 text-center">
          <h1 className="text-4xl sm:text-6xl font-pixel text-red-500 tracking-wider font-bold drop-shadow-[4px_4px_0_0_#000000]">YOU DIED!</h1>
          <p className="text-md sm:text-lg font-retro text-slate-300 max-w-md">Thy focus health was depleted by Phantoms of delay and slacking! Rest, Steve! Grab thy wooden sword and try again.</p>
          <button
            onClick={() => {
              setAvatarHealth(3);
              setWorkMode('survival');
              setUserScore(p => Math.max(p - 30, 0));
              playMcSound('levelup');
            }}
            className="bg-red-600 hover:bg-red-500 text-white font-pixel px-6 py-3 border-4 border-slate-950 cursor-pointer text-xs"
          >
            RESPAWN & RECOVERY
          </button>
        </div>
      )}

      {/* Simulated distraction blocker overlays */}
      {distractionOverlay && (
        <div className="fixed inset-0 bg-slate-950/90 z-40 flex flex-col items-center justify-center space-y-4 p-4 text-center">
          <span className="text-5xl">💥</span>
          <h3 className="text-xl font-pixel text-yellow-400">CREEPER BLEW UP THY PORTAL!</h3>
          <p className="text-sm font-retro text-slate-300 max-w-sm">
            Questmaster Redstone Focus Shield blocked your attempt to visit <strong>{distractionOverlay}</strong>. Stay focused on your active quests to survive!
          </p>
          <button
            onClick={() => setDistractionOverlay(null)}
            className="bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-pixel text-[10px] px-4 py-2 cursor-pointer border-2 border-yellow-600"
          >
            RETURN TO COBBLESTONES
          </button>
        </div>
      )}

      {/* Main Header Desk */}
      <header className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 py-4 px-6 mb-6 bg-slate-900 border-4 border-slate-800 shadow-[4px_4px_0_0_#1e293b]">
        {/* Logo and Name */}
        <div className="flex items-center gap-3">
          <span className="text-3xl sm:text-4xl animate-pulse">🏰</span>
          <div>
            <h1 className="text-lg sm:text-xl font-pixel text-yellow-400 tracking-widest flex items-center gap-1.5 leading-none">
              QUESTMASTER
            </h1>
            <p className="text-xs font-retro text-slate-400 mt-1">Minecraft AI-Powered Target Controller & Quest Log</p>
          </div>
        </div>

        {/* Dynamic Game Menu bar */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Sound toggle controls */}
          <button
            onClick={() => { setSoundEnabled(!soundEnabled); playMcSound('click'); }}
            className="p-1 px-2.5 bg-slate-950 border border-slate-800 text-slate-400 hover:text-white text-xs font-pixel flex items-center gap-1.5 cursor-pointer"
            title="Toggle Questmaster speech and retro effects"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-red-500" />}
            <span className="text-[10px]">{soundEnabled ? 'VOICE ON' : 'MUTED'}</span>
          </button>

          {/* Google Sign In status */}
          {googleUser ? (
            <div className="flex items-center gap-2 bg-slate-950 text-xs font-retro border border-slate-800 px-3 py-1">
              {googleUser.photoURL ? (
                <img src={googleUser.photoURL} alt="Profile" className="w-5 h-5 rounded-none border border-slate-700" referrerpolicy="no-referrer" />
              ) : (
                <UserIcon className="w-4 h-4 text-emerald-400" />
              )}
              <span className="text-[11px] text-slate-300 hidden sm:inline">{googleUser.displayName}</span>
              {googleUser.uid === "steve-sandbox-uid" && (
                <span className="bg-amber-950 text-amber-500 border border-amber-800 px-1 py-0.5 text-[8.5px] font-pixel scale-90">SIMULATED</span>
              )}
              <button
                onClick={handleGoogleLogout}
                className="text-red-400 hover:text-red-300 hover:underline font-pixel text-[8px] pl-1.5 border-l border-slate-800 cursor-pointer"
              >
                DISCONNECT
              </button>
            </div>
          ) : (
            <button
              onClick={handleGoogleLogin}
              className="bg-slate-850 hover:bg-slate-800 text-slate-200 border-2 border-slate-700 hover:border-slate-600 px-3 py-1.5 text-[9px] font-pixel flex items-center gap-1.5 cursor-pointer shadow-[2px_2px_0_0_#020617]"
              title="Authenticate Google for direct calendar scheduling"
            >
              <span className="text-red-500 font-bold">G</span> Sign in with Google
            </button>
          )}

          {/* Firebase Cloud Sync status */}
          {firebaseUser ? (
            <div className="flex items-center gap-2 bg-slate-950 text-xs font-retro border border-emerald-800/80 px-3 py-1">
              <span className="text-emerald-400 font-pixel text-[10px]">☁️ CLOUD ACTIVE:</span>
              <span className="text-[11px] text-slate-300 max-w-[120px] truncate">{firebaseUser.displayName || firebaseUser.email || 'Steve'}</span>
              <button
                onClick={handleFirebaseLogout}
                className="text-red-400 hover:text-red-300 hover:underline font-pixel text-[8px] pl-1.5 border-l border-slate-800 cursor-pointer"
              >
                UNLINK
              </button>
            </div>
          ) : (
            <button
              onClick={handleFirebaseLogin}
              disabled={firebaseLoading}
              className="bg-emerald-950 hover:bg-emerald-900 text-emerald-300 border-2 border-emerald-800 hover:border-emerald-700 px-3 py-1.5 text-[9px] font-pixel flex items-center gap-1.5 cursor-pointer shadow-[2px_2px_0_0_#020617]"
              title="Connect to Firebase Firestore to persist and autosave your quests across devices"
            >
              {firebaseLoading ? (
                <span>Loading...</span>
              ) : (
                <>
                  <span className="text-emerald-400 font-bold">☁️</span> Connect Cloud Db
                </>
              )}
            </button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Avatar Stats & work modes (Lg: col-span-4) */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* MINECRAFT CHARACTER STATS HUB */}
          <section className="bg-slate-900 border-4 border-slate-800 p-5 shadow-[4px_4px_0_0_#1e293b]">
            <h3 className="text-xs font-pixel text-slate-400 mb-3 uppercase tracking-wider">Steve Account Status</h3>
            <div className="flex items-start gap-4">
              <div className="relative w-16 h-16 bg-slate-950 border-4 border-slate-800 flex items-center justify-center text-3xl">
                👨‍🚀
                <div className="absolute -bottom-1 -right-1 bg-yellow-500 text-slate-950 font-pixel text-[8px] px-1 rounded-none font-bold">
                  XP{streak.streakCount * 12 + userScore}
                </div>
              </div>
              <div className="flex-1 space-y-1.5">
                <p className="text-sm font-pixel text-slate-100 flex items-center gap-1">
                  STEVE <span className="text-xs font-retro text-slate-500">Lv.{Math.floor(userScore / 100) + 1}</span>
                </p>
                {/* Health hearts bar */}
                <div className="flex items-center gap-1">
                  {[1, 2, 3].map((heartIndex) => (
                    <Heart 
                      key={heartIndex} 
                      className={`w-4 h-4 shrink-0 ${
                        heartIndex <= avatarHealth 
                          ? 'text-red-500 fill-red-600 animate-pulse' 
                          : 'text-slate-700'
                      }`} 
                    />
                  ))}
                  <span className="text-[9px] font-pixel text-slate-400 ml-1.5">({avatarHealth}/3 Hearts)</span>
                </div>
                {/* Consistency dynamic index */}
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-slate-950 h-3 border border-slate-800 p-[1px]">
                    <div 
                      className="bg-yellow-500 h-full" 
                      style={{ width: `${streak.consistencyIndex}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-pixel text-yellow-400 shrink-0 font-bold">{streak.consistencyIndex}% Rating</span>
                </div>
              </div>
            </div>
          </section>

          {/* DYNAMIC MODE CONTROLLERS */}
          <section className="bg-slate-900 border-4 border-slate-800 p-5 shadow-[4px_4px_0_0_#1e293b]">
            <h3 className="text-xs font-pixel text-slate-400 mb-3 uppercase tracking-wider">Play Work Modes:</h3>
            <div className="grid grid-cols-3 gap-2">
              
              {/* Survival Mode */}
              <button
                onClick={() => { setWorkMode('survival'); playMcSound('click'); }}
                className={`flex flex-col items-center justify-between p-2 pb-3 border-2 text-center cursor-pointer ${
                  workMode === 'survival'
                    ? 'bg-slate-950 border-yellow-500 text-yellow-400'
                    : 'bg-slate-900 border-slate-950 hover:border-slate-800 text-slate-400'
                }`}
              >
                <span className="text-lg">🏕️</span>
                <span className="text-[9px] font-pixel mt-2 leading-none">Survival</span>
                <span className="text-[10px] font-retro text-slate-500 mt-1">Normal rest</span>
              </button>

              {/* Hardcore Mode */}
              <button
                onClick={() => { setWorkMode('hardcore'); playMcSound('click'); }}
                className={`flex flex-col items-center justify-between p-2 pb-3 border-2 text-center cursor-pointer ${
                  workMode === 'hardcore'
                    ? 'bg-red-950 border-red-500 text-red-200 font-bold'
                    : 'bg-slate-900 border-slate-950 hover:border-slate-800 text-slate-400'
                }`}
                title="Only boss deadline tasks permitted, exit session causes Slacking damage!"
              >
                <span className="text-lg animate-bounce">💀</span>
                <span className="text-[9px] font-pixel mt-2 leading-none">Hardcore</span>
                <span className="text-[10px] font-retro text-slate-500 mt-1">Risk of dmg</span>
              </button>

              {/* Creative Mode */}
              <button
                onClick={() => { setWorkMode('creative'); playMcSound('click'); }}
                className={`flex flex-col items-center justify-between p-2 pb-3 border-2 text-center cursor-pointer ${
                  workMode === 'creative'
                    ? 'bg-emerald-950 border-emerald-500 text-emerald-300'
                    : 'bg-slate-900 border-slate-950 hover:border-slate-800 text-slate-400'
                }`}
                title="Cozy relaxed habits, fewer alerts, sound chimes"
              >
                <span className="text-lg">🎨</span>
                <span className="text-[9px] font-pixel mt-2 leading-none">Creative</span>
                <span className="text-[10px] font-retro text-slate-500 mt-1">No alarm</span>
              </button>
            </div>
          </section>

          {/* DYNAMIC ADVISOR DIALOG BOX & SPEECH RECOGNITION */}
          <section className="bg-slate-900 border-4 border-slate-800 p-5 shadow-[4px_4px_0_0_#1e293b]">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
              <h3 className="text-xs font-pixel text-yellow-500">QUESTMASTER</h3>
              <span className={`text-[9px] font-pixel px-1.5 py-0.5 border ${
                chirpMood === 'urgent' ? 'bg-red-950 border-red-700 text-red-400' :
                chirpMood === 'soothing' ? 'bg-blue-950 border-blue-700 text-blue-400' :
                'bg-slate-950 border-slate-700 text-slate-400'
              }`}>
                {chirpMood.toUpperCase()}
              </span>
            </div>

            <div className="bg-slate-950 p-3.5 border-2 border-slate-800 font-retro text-slate-300 text-sm leading-relaxed relative min-h-[90px] flex items-start gap-2.5">
              <span className="text-2xl pt-1">🦜</span>
              <div>
                <p className="italic font-retro">"{questmasterChirp}"</p>
              </div>
            </div>

            {/* Voice Dictation Speech activation panel */}
            <div className="mt-4 flex items-center justify-between gap-3 bg-slate-950 p-2 border border-slate-800">
              <span className="text-[10px] font-pixel text-slate-500">VOICE ACTION:</span>
              <button
                id="voice-dictate-trigger"
                onClick={startSpeechRecognition}
                disabled={speechDictating}
                className={`px-3 py-1 text-[10px] font-pixel flex items-center gap-1.5 cursor-pointer border-2 transition-all ${
                  speechDictating 
                    ? 'bg-red-800 border-red-600 text-white animate-pulse' 
                    : 'bg-yellow-500 border-yellow-600 text-slate-950 hover:bg-yellow-400'
                }`}
              >
                {speechDictating ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                {speechDictating ? "LISTENING..." : "DICTATE"}
              </button>
            </div>
          </section>

          {/* DYNAMIC PRODUCTIVITY PATHS (Ask Questmaster) */}
          <section className="bg-slate-900 border-4 border-slate-800 p-5 shadow-[4px_4px_0_0_#1e293b]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-pixel text-slate-400 uppercase tracking-widest">Efficiency Paths</h3>
              <button
                onClick={fetchQuestmasterRoutes}
                disabled={loadingRoute}
                className="bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-pixel text-[9px] px-2 py-1.5 border-2 border-yellow-600 flex items-center gap-1 cursor-pointer disabled:opacity-40"
              >
                <RefreshCw className={`w-3 h-3 ${loadingRoute ? 'animate-spin' : ''}`} />
                SMELT PATHS
              </button>
            </div>

            {routePlan ? (
              <div className="space-y-4 text-xs font-retro bg-slate-950 p-3 border-2 border-slate-800 leading-snug">
                <div>
                  <h4 className="font-pixel text-[10px] text-yellow-400">☀️ DAILY TIMETABLE ROUTE:</h4>
                  <p className="text-slate-300 mt-1">{routePlan.recommendedTimes}</p>
                </div>
                <div className="border-t border-slate-800 pt-2">
                  <h4 className="font-pixel text-[10px] text-emerald-400">🌿 SPECTATOR BREAK TACTICS:</h4>
                  <p className="text-slate-300 mt-1">{routePlan.breakStrategy}</p>
                </div>
                <div className="border-t border-slate-800 pt-2 font-semibold">
                  <h4 className="font-pixel text-[10px] text-yellow-500">🗡️ STRATEGY VS. SLACKING:</h4>
                  <p className="text-slate-300 mt-1">{routePlan.efficiencyRoute}</p>
                </div>
                <div className="border-t border-slate-800 pt-2 italic">
                  <h4 className="font-pixel text-[10px] text-indigo-400">🌙 BEDTIME COACHING:</h4>
                  <p className="text-slate-300 mt-1">{routePlan.sleepCoaching}</p>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 bg-slate-950 border border-slate-800 font-retro text-slate-500">
                <p>Click "Smelt Paths" to analyze historical patterns, sleep, and active quest priorities.</p>
              </div>
            )}
          </section>

          {/* HEURISTICS AGENT PANEL */}
          <section className="bg-slate-900 border-4 border-slate-800 p-5 shadow-[4px_4px_0_0_#1e293b] space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="text-xs font-pixel text-yellow-500 uppercase tracking-wider flex items-center gap-1.5">
                🧠 HEURISTICS AGENT WATCHER
              </h3>
              <span className="text-[8px] font-pixel bg-indigo-950 text-indigo-400 border border-indigo-800 px-2 py-0.5 animate-pulse">
                HEURISTIC CALC_ACTIVE
              </span>
            </div>

            <p className="text-[11px] font-retro text-slate-400 leading-relaxed">
              Questmaster's Heuristic Watcher monitors your offline sleep logs, focus consistency, and app distractions to calculate physical phantoms threat levels.
            </p>

            <div className="space-y-2.5">
              {/* Rest Status card */}
              <div className={`p-3 border-2 ${parseFloat(averageSleep) < 7.0 ? 'bg-red-950/40 border-red-900/60' : 'bg-slate-950 border-slate-800'}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-pixel text-slate-200">💤 REST HABITS STATUS:</span>
                  <span className={`text-[9px] font-pixel ${parseFloat(averageSleep) < 7.0 ? 'text-red-400' : 'text-emerald-400'}`}>
                    AVG: {averageSleep} HRS
                  </span>
                </div>
                <p className="text-[10.5px] font-retro text-slate-400 mt-1.5 leading-snug">
                  {parseFloat(averageSleep) < 7.0 
                    ? "⚠️ [REST DEFICIT] Steve is sluggish. Phantoms of exhaustion will deal +40% slacking damage during sessions!"
                    : "🟢 [REST STABLE] Healthy sleeping logs synchronized. Natural health recovery multiplier active."}
                </p>
              </div>

              {/* Infractions Tracker card */}
              <div className={`p-3 border-2 ${distractionRate > 2 ? 'bg-amber-950/40 border-amber-900/60' : 'bg-slate-950 border-slate-800'}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-pixel text-slate-200">⚔️ INFRACTION RISK RATIO:</span>
                  <span className={`text-[9px] font-pixel ${distractionRate > 2 ? 'text-red-400' : 'text-emerald-400'}`}>
                    {distractionRate} INFRACTIONS
                  </span>
                </div>
                <p className="text-[10.5px] font-retro text-slate-400 mt-1.5 leading-snug">
                  {distractionRate > 2 
                    ? "⚠️ [HIGH RISK] Frequent browser / distraction triggers. Procrastination creepers are actively nesting in your system rails!"
                    : "🟢 [SANCTUARY STABLE] Perfect focus barrier maintained. Focus shields fully powered."}
                </p>
              </div>
            </div>
          </section>

          {/* CONFIGURABLE APP BLOCKERS LIST */}
          <section className="bg-slate-900 border-4 border-slate-800 p-5 shadow-[4px_4px_0_0_#1e293b] space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="text-xs font-pixel text-slate-400 uppercase tracking-wider">
                🛑 CONFIGURABLE APP BLOCKERS
              </h3>
            </div>

            <p className="text-[11px] font-retro text-slate-400 leading-snug">
              Add custom distraction application names. Our native Python agent pulls this list and will terminate them instantly!
            </p>

            <form onSubmit={handleAddBlocklistApp} className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. steam, discord, chrome"
                value={newBlockApp}
                onChange={(e) => setNewBlockApp(e.target.value)}
                className="flex-1 bg-slate-950 border-2 border-slate-800 text-xs text-white px-2.5 py-1.5 outline-none font-mono focus:border-red-500 rounded-none"
              />
              <button
                type="submit"
                className="bg-red-900 hover:bg-red-800 border-2 border-red-700 hover:border-red-600 text-white font-pixel text-[9px] px-3.5 cursor-pointer rounded-none"
              >
                BLOCK APP
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5">
              {blocklist.map((app) => (
                <span
                  key={app}
                  className="bg-slate-950 border border-slate-800 text-[10px] font-mono text-red-400 px-2 py-1 flex items-center gap-1.5"
                >
                  {app}
                  <button
                    type="button"
                    onClick={() => handleRemoveBlocklistApp(app)}
                    className="text-slate-500 hover:text-red-500 font-bold"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </section>

          {/* GOOGLE HEALTH / GOOGLE FIT SYNC */}
          <section className="bg-slate-900 border-4 border-slate-800 p-5 shadow-[4px_4px_0_0_#1e293b] space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="text-xs font-pixel text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                ⚡ GOOGLE HEALTH CLOUD
              </h3>
              <span className={`text-[8px] font-pixel border px-2 py-0.5 ${
                googleFitConnected 
                  ? 'bg-indigo-950 text-indigo-400 border-indigo-800' 
                  : 'bg-slate-950 text-slate-500 border-slate-800'
              }`}>
                {googleFitConnected ? "FIT COUPLING SUCCESS" : "DISCONNECTED"}
              </span>
            </div>

            <p className="text-[11px] font-retro text-slate-400 leading-relaxed">
              Couple Questmaster with your Google Fit health cloud database. We will automatically fetch sleeping loops and sleep metrics!
            </p>

            <div className="flex gap-2.5">
              {!googleFitConnected ? (
                <button
                  type="button"
                  onClick={handleGoogleFitSync}
                  disabled={googleFitLoading}
                  className="flex-1 bg-indigo-700 hover:bg-indigo-600 border-2 border-indigo-800 text-white font-pixel text-[9.5px] py-2 cursor-pointer disabled:opacity-40 text-center"
                >
                  {googleFitLoading ? "LINKING COUPLING..." : "🔗 LINK GOOGLE FIT HEALTH SYNC"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePullSleepLogs}
                  disabled={googleFitLoading}
                  className="flex-1 bg-emerald-700 hover:bg-emerald-600 border-2 border-emerald-800 text-white font-pixel text-[9.5px] py-2 cursor-pointer disabled:opacity-40 text-center"
                >
                  {googleFitLoading ? "PULLING..." : "⚡ PULL GOOGLE FIT SLEEP LOGS"}
                </button>
              )}
            </div>

            {!googleFitConfigured && (
              <div className="border border-indigo-900/40 p-2 bg-slate-950/40 text-[9.5px] font-retro text-indigo-300">
                <span className="font-pixel text-[9px] text-yellow-500 block">ℹ️ DEV PLAYGROUND NOTE:</span>
                Google Fit Credentials unconfigured in Settings. Running in beautiful, secure local fallback mode. Logs will be simulated deterministically until secrets are configured.
              </div>
            )}
          </section>

          {/* SIMULATED APP PORTALS / BLOCKER PREVIEW */}
          <section className="bg-slate-900 border-4 border-slate-800 p-5 shadow-[4px_4px_0_0_#1e293b] space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h3 className="text-xs font-pixel text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                🛡️ REDSTONE PYTHON AGENT
              </h3>
              <span className={`text-[8px] font-pixel border px-2 py-0.5 ${
                isPythonConnected 
                  ? 'bg-emerald-950 text-emerald-400 border-emerald-800' 
                  : 'bg-amber-950 text-amber-500 border-amber-800 animate-pulse'
              }`}>
                {isPythonConnected ? "LINKED COUPLING" : "WAITING FOR LOCALHOST"}
              </span>
            </div>

            {/* Connection Information */}
            <div className="bg-slate-950 p-2.5 border border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-pixel">
                <span className="text-slate-500">Core Sync Bridge:</span>
                <span className="text-cyan-400 font-mono">STATUS ENDPOINT</span>
              </div>
              <div className="flex items-center justify-between text-[10px] font-pixel">
                <span className="text-slate-500">Overlay Windows HUD:</span>
                <span className="text-rose-400">Tkinter Fullscreen Lock</span>
              </div>
              <div className="flex items-center justify-between text-[10px] font-pixel">
                <span className="text-slate-500">Native Push Alarm:</span>
                <span className="text-purple-400">System Notification Hooks</span>
              </div>
            </div>

            {/* Simulated app triggers */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-pixel text-slate-300 block">⚡ TEST INSTANT NATIVE BLOCKERS:</label>
              <div className="grid grid-cols-3 gap-2">
                {['discord', 'spotify', 'chrome'].map(app => (
                  <button
                    key={app}
                    onClick={async () => {
                      playMcSound('hit');
                      try {
                        const res = await fetch("/api/agent/report-block", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ appName: app })
                        });
                        const data = await res.json();
                        if (data.success) {
                          setLocalAgentAlerts(data.state.recentAlerts);
                          processIncomingAlerts(data.state.recentAlerts);
                        }
                      } catch (e) {}
                    }}
                    className="bg-slate-950 border border-slate-800 hover:border-red-500 text-red-500 hover:text-red-400 p-1.5 text-center font-pixel text-[8.5px] cursor-pointer"
                  >
                    {app.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Incident logs */}
            {localAgentAlerts.length > 0 && (
              <div className="bg-slate-950 p-2.5 border border-red-950/60 max-h-24 overflow-y-auto space-y-1.5">
                <span className="text-[9px] font-pixel text-red-500 block">🛡️ RECENT DEVICE INCIDENTS:</span>
                {localAgentAlerts.map((alert: any) => (
                  <div key={alert.id} className="text-[9.5px] font-retro text-slate-300 flex items-center justify-between border-b border-slate-900 pb-0.5">
                    <span className="text-red-400 truncate max-w-[140px]">🚫 Closed unapproved {alert.appName}</span>
                    <span className="text-slate-600 font-mono text-[8px]">{alert.time}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Code Extraction instruction */}
            <div className="border border-slate-800 p-3 bg-slate-950/60 text-[10px] font-retro text-slate-300 space-y-2">
              <p className="font-bold font-pixel text-[9px] text-yellow-500">🛠️ LAUNCH THY COMPANION INSTANTLY:</p>
              
              <div className="space-y-1 bg-slate-900/60 p-2 border border-slate-800 rounded">
                <span className="font-pixel text-[8.5px] text-emerald-400 block">⭐ OPTION A: ZERO-SETUP SIMULATOR</span>
                <p className="text-[9.5px] leading-relaxed text-slate-400">
                  Click the <strong>Instant Native Blocker test buttons</strong> above! This safely simulates the background OS process-interception directly inside thy sandbox browser. Try it out to watch the hearts fluctuate, screen shake, and play classic Minecraft hurt sounds!
                </p>
              </div>

              <div className="space-y-1.5 bg-slate-900/60 p-2 border border-slate-800 rounded">
                <span className="font-pixel text-[8.5px] text-cyan-400 block">📦 OPTION B: ZERO-CONSOLE DOUBLE-CLICK</span>
                <p className="text-[9.5px] leading-relaxed text-slate-400">
                  Rather not write terminal command lines? Smelt thy Python agent into a standalone desktop application using <strong>PyInstaller</strong>! This packages the entire agent, Tkinter HUD, and process-blocker into a simple <strong>1-Click Executable</strong> icon:
                </p>
                <div className="bg-slate-950 border border-slate-800/80 p-1.5 rounded space-y-1">
                  <span className="text-[8px] font-mono text-slate-500 uppercase">To assemble executable:</span>
                  <code className="block select-all bg-slate-900 text-yellow-400 font-mono text-[8.5px] p-1 border border-slate-800 overflow-x-auto whitespace-pre">pip install pyinstaller psutil && pyinstaller --onefile --noconsole questmaster_local_agent.py</code>
                </div>
                <p className="text-[9px] text-slate-500">
                  Once compiled, double-click the newly crafted <code className="text-cyan-400 bg-slate-900 border border-slate-800 px-1 py-0.5 font-mono text-[9px]">questmaster_local_agent.exe</code> (or app binary) to instantly anchor Steve's floating hearts right onto thy monitor!
                </p>
              </div>
            </div>
          </section>

        </div>

        {/* Right Side: Quest Logs Cards and Forms (Lg: col-span-8) */}
        <div className="lg:col-span-8 space-y-6">

          {/* ACTIVE SPECTATOR MODE BLOCK SCREEN */}
          {workMode === 'spectator' && (
            <div className="bg-indigo-950 border-4 border-indigo-800 p-6 flex flex-col items-center justify-center text-center space-y-4 shadow-[8px_8px_0_0_#000]">
              <span className="text-5xl animate-bounce">🌳</span>
              <h1 className="text-lg font-pixel text-yellow-400">🚫 DIGITAL COOLDOWN ACTIVE</h1>
              <p className="max-w-md font-retro text-slate-300 text-sm leading-relaxed">
                Steve is currently resting in Spectator Mode! To enforce cognitive breaks, thy device access is restricted. Look away from thy monitor slots and explore the physical world!
              </p>
              
              <div className="text-2xl font-pixel text-yellow-400 py-2">
                ⏳ Rest countdown: {sessionMinutes}:{sessionSeconds < 10 ? '0' + sessionSeconds : sessionSeconds}
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={async () => {
                    playMcSound('hit');
                    try {
                      const res = await fetch("/api/agent/emergency-bypass", { method: "POST" });
                      const data = await res.json();
                      if (data.success) {
                        setWorkMode('survival');
                        setSessionRunning(false);
                        setAvatarHealth(data.state.userHealth);
                        setNotifications(prev => [
                          ...prev,
                          { id: 'bypass-' + Date.now(), text: "⚡ [OVERRIDE] Emergency break bypass activated. Lost 1 heart!" }
                        ]);
                      }
                    } catch (e) {}
                  }}
                  className="bg-red-900 hover:bg-red-800 text-[10px] font-pixel border-2 border-red-700 text-white px-4 py-2.5 cursor-pointer"
                >
                  Emergency Bypass override (-1 Heart)
                </button>
                <button
                  onClick={() => {
                    setSessionMinutes(0);
                    setSessionSeconds(1);
                  }}
                  className="bg-slate-900 hover:bg-slate-800 text-[10px] font-pixel text-slate-400 px-4 py-2.5 cursor-pointer border-2 border-slate-700"
                >
                  Fast Rest Complete
                </button>
              </div>
            </div>
          )}

          {/* ACTIVE TIMER BOX (When running) */}
          {sessionRunning && workMode !== 'spectator' && workMode !== 'sleeping' && (
            <div className={`border-4 p-5 flex flex-col sm:flex-row items-center justify-between gap-4 ${
              currentSessionType === 'work' ? 'bg-slate-900 border-yellow-500' : 'bg-emerald-950 border-emerald-500'
            }`}>
              <div className="space-y-1 text-center sm:text-left">
                <p className="text-[9px] font-pixel text-slate-400">
                  {currentSessionType === 'work' ? '🔥 MINING TIME FOCUS IN PROGRESS' : '🍵 SPECTATOR REST'}
                </p>
                <h4 className="text-md font-pixel text-slate-100">{activeTask?.title || 'Farming focus...'}</h4>
                <p className="text-xs font-retro text-slate-300">Do not click other navigation tabs or lose Steve's focus hearts!</p>
              </div>

              <div className="flex items-center gap-4">
                <span className="text-2xl sm:text-3xl font-pixel text-yellow-400 tracking-wider">
                  {sessionMinutes}:{sessionSeconds < 10 ? '0' + sessionSeconds : sessionSeconds}
                </span>
                <button
                  id="exit-timer-btn"
                  onClick={handleExitSessionPrematurely}
                  className="bg-red-600 hover:bg-red-500 text-white font-pixel text-[9px] px-3 py-2 border border-red-700 cursor-pointer"
                >
                  ABORT
                </button>
              </div>
            </div>
          )}

          {/* SLATE ALLIANCE SYSTEM SETTINGS */}
          <section className="bg-slate-900 border-4 border-slate-800 p-5 shadow-[4px_4px_0_0_#1e293b] flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center md:text-left">
              <span className="text-yellow-400 font-pixel text-xs block">⚙️ FOCUS ALLOCATOR ENGINE</span>
              <p className="text-xs font-retro text-slate-500">Configure total available daily study/mining hours capacity</p>
            </div>
            
            <div className="flex items-center gap-3 w-full md:w-auto">
              <input
                type="range"
                min="1"
                max="12"
                value={selectedSpeed}
                onChange={(e) => {
                  setSelectedSpeed(Number(e.target.value));
                  playMcSound('click');
                }}
                className="w-full md:w-40 accent-yellow-500"
              />
              <span className="text-xs font-pixel text-yellow-400 shrink-0">{selectedSpeed} SMELT HR</span>
            </div>
          </section>

          {/* ACTIVE NOTIFICATIONS SIMULATOR (Drawn like retro alerts) */}
          {notifications.length > 0 && (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-pixel text-slate-400">PASSIVE REMINDERS:</span>
                <button 
                  onClick={() => setNotifications([])} 
                  className="text-red-400 hover:text-red-300 font-pixel text-[8px]"
                >
                  CLEAR QUEST LOGS
                </button>
              </div>
              <div className="max-h-24 overflow-y-auto pr-1 space-y-1">
                {notifications.slice(-4).map(note => (
                  <div key={note.id} className="bg-slate-900 border border-slate-800 px-3 py-1 text-xs font-retro text-slate-300 flex items-center justify-between rounded-none animate-slide-in">
                    <span>{note.text}</span>
                    <button onClick={() => setNotifications(prev => prev.filter(n => n.id !== note.id))}>
                      <X className="w-3.5 h-3.5 hover:text-white" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SPLIT SCREEN: NEW QUEST FORM & BEDTIME SLEEP LOGGER */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            
            {/* QUEST FORM COMPONENT */}
            <TaskForm onAddTask={handleAddTask} isSubmitting={loadingPriorities} />

            {/* BEDTIME SLEEP LOG FORM */}
            <form onSubmit={handleAddSleepRecord} className="bg-slate-900 border-4 border-slate-800 p-5 shadow-[4px_4px_0_0_#1e293b] space-y-4">
              <div className="flex items-center gap-2 pb-2.5 border-b-2 border-slate-800">
                <span className="text-2xl">🛌</span>
                <div>
                  <h3 className="text-xs font-pixel text-yellow-400 tracking-wider">BEDTIME RECHARGER</h3>
                  <p className="text-xs font-retro text-slate-400">Log bedtime hours to protect the central health bar</p>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-pixel text-slate-300 block">Hours Slept tonight:</label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="1"
                    max="14"
                    value={sleepHours}
                    onChange={(e) => setSleepHours(Number(e.target.value))}
                    className="flex-1 accent-indigo-500"
                  />
                  <span className="text-xs font-pixel text-indigo-400 w-12 font-bold">{sleepHours} hrs</span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-pixel text-slate-300 block">Rest Quality Rating:</label>
                <select
                  value={sleepQuality}
                  onChange={(e) => setSleepQuality(Number(e.target.value))}
                  className="w-full text-xs font-retro bg-slate-950 border-2 border-slate-800 text-white outline-none focus:border-indigo-500 rounded-none px-3 py-1.5"
                >
                  <option value={5}>⭐⭐⭐⭐⭐ (No Monsters Nearby / sound rest)</option>
                  <option value={4}>⭐⭐⭐⭐ (Minor Phantoms / regular rest)</option>
                  <option value={3}>⭐⭐⭐ (Mediocre survival sleep)</option>
                  <option value={2}>⭐⭐ (Sluggish focus / bad rest)</option>
                  <option value={1}>⭐ (Awful! Haunting creepers)</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full bg-indigo-700 hover:bg-indigo-600 border-2 border-indigo-800 text-white font-pixel text-[10px] py-2 cursor-pointer rounded-none"
              >
                LOG SLEEP TO REGISTER
              </button>
            </form>
          </div>

          {/* ACTIVE QUEST CARDS LOG */}
          <section className="space-y-4">
            <h3 className="text-xs font-pixel text-slate-300 tracking-widest flex items-center justify-between">
              <span>🏰 ACTIVE QUEST CHESTS:</span>
              <span className="text-[11px] font-retro text-slate-500">{tasks.length} active logs</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {tasks.map(task => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onToggleMicrostep={handleToggleMicrostep}
                  onDeleteTask={(id) => {
                    playMcSound('hit');
                    setTasks(prev => prev.filter(t => t.id !== id));
                  }}
                  onSyncToGoogleCalendar={handleSyncToCalendar}
                  isCalendarSynced={!!syncedEventIds[task.id]}
                  onStartSession={handleStartSession}
                  onAddManualStep={handleAddManualStep}
                  onRearrangeSteps={handleRearrangeSteps}
                  onRefreshMicrosteps={handleRefreshMicrosteps}
                  onUpdatePriority={handleUpdatePriority}
                  onDeleteMicrostep={handleDeleteMicrostep}
                />
              ))}

              {tasks.length === 0 && (
                <div className="col-span-1 md:col-span-2 text-center py-10 bg-slate-900 border-4 border-slate-850 p-6">
                  <span className="text-4xl">📦</span>
                  <h4 className="text-sm font-pixel text-slate-300 mt-2">THY CHEST LOG IS EMPTY!</h4>
                  <p className="text-xs font-retro text-slate-500 mt-1 max-w-sm mx-auto">
                    Take manual control or add quest details in the form above to let Questmaster forge thy daily microsteps sequential logs!
                  </p>
                </div>
              )}
            </div>
          </section>

        </div>
      </main>

      {/* PERFORMANCE SESSION REVIEW LOGS MODAL */}
      {showLogModal && (
        <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border-4 border-slate-800 p-6 max-w-md w-full space-y-4 font-retro shadow-[8px_8px_0_0_#000]">
            <h3 className="text-sm font-pixel text-yellow-400">⚔️ QUEST BLOCK REVIEWED</h3>
            <p className="text-xs text-slate-400 mt-1">
              Submit thy mining focus logs to earn consistency index points!
            </p>

            <div className="space-y-2">
              <label className="text-[10px] font-pixel text-slate-300 block">Focused Level stars:</label>
              <div className="flex gap-2">
                {[1,2,3,4,5].map(val => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => { setLogFocus(val); playMcSound('click'); }}
                    className={`p-1 font-pixel text-xs flex-1 border-2 ${logFocus === val ? 'bg-yellow-500 border-yellow-600 text-slate-950' : 'bg-slate-950 border-slate-800'}`}
                  >
                    ⭐{val}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-pixel text-slate-300 block">Performance Quality:</label>
              <select
                value={logQuality}
                onChange={(e) => setLogQuality(Number(e.target.value))}
                className="w-full text-xs font-retro bg-slate-950 border-2 border-slate-800 text-white p-2 rounded-none"
              >
                <option value={5}>👑 Flawless smelting without slacking</option>
                <option value={4}>🛡️ Moderate mining with minor distractions</option>
                <option value={3}>⛏️ Average cobblestone collection</option>
                <option value={2}>💤 Sluggish performance</option>
                <option value={1}>💀 Constant Phantoms and distraction tabs</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-pixel text-slate-300 block">Quest Notes:</label>
              <textarea
                value={logNotes}
                onChange={(e) => setLogNotes(e.target.value)}
                placeholder="Write any logs remarks for the Questmaster..."
                className="w-full text-xs font-retro bg-slate-950 border-2 border-slate-800 text-white p-2 h-16 rounded-none resize-none"
              />
            </div>

            <button
              onClick={handleSaveSessionLog}
              className="w-full bg-yellow-500 text-slate-950 border-2 border-yellow-600 hover:bg-yellow-400 py-3 font-pixel text-xs cursor-pointer rounded-none"
            >
              SAVE BLOCK & SPECTATE WORLD
            </button>
          </div>
        </div>
      )}

      {/* GOOGLE CALENDAR CONFIRMATION MODAL */}
      {confirmCalendarTask && (
        <div className="fixed inset-0 bg-slate-950/85 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border-4 border-slate-800 p-6 max-w-md w-full space-y-4 font-retro shadow-[8px_8px_0_0_#000] border-yellow-600/50">
            <h3 className="text-sm font-pixel text-yellow-400 flex items-center gap-2">
              <span>📅 FORGE CALENDAR AGENDA</span>
            </h3>
            <p className="text-xs text-slate-300">
              Shall we forge this quest onto thy Google Calendar as a target agenda event?
            </p>
            <div className="bg-slate-950 border-2 border-slate-800 p-3 text-xs space-y-1">
              <div className="text-slate-400 font-pixel text-[10px]">EVENT TITLE:</div>
              <div className="text-slate-100 font-semibold text-[11px]">🏰 [Quest] {confirmCalendarTask.title}</div>
              <div className="text-slate-400 font-pixel text-[10px] mt-2">DUE DATE / HORIZON:</div>
              <div className="text-slate-100">{confirmCalendarTask.dueDate || 'Continuous daily habit'}</div>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                onClick={executeSyncToCalendar}
                className="flex-1 bg-indigo-700 hover:bg-indigo-600 border-2 border-indigo-800 text-white font-pixel text-[10px] py-2 cursor-pointer rounded-none"
              >
                FORGE EVENT
              </button>
              <button
                onClick={() => setConfirmCalendarTask(null)}
                className="flex-1 bg-slate-800 hover:bg-slate-700 border-2 border-slate-700 text-slate-300 font-pixel text-[10px] py-2 cursor-pointer rounded-none"
              >
                CANCEL
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
