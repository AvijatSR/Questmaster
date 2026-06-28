/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialization helper for Gemini SDK to avoid startup crashes if key is omitted
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (aiClient) return aiClient;
  
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    console.warn("WARNING: GEMINI_API_KEY is not configured or contains placeholder. Fallback mode active.");
    throw new Error("GEMINI_API_KEY_MISSING");
  }
  
  aiClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
  return aiClient;
}

// State for local python device agent companion sync
const localAgentState = {
  isFocusActive: false,
  currentQuestTitle: "",
  userHealth: 3,
  userXp: 100,
  workMode: "survival",
  blocklist: ["discord", "steam", "riotclient", "epicgames", "chrome", "firefox", "spotify"],
  recentAlerts: [] as Array<{ id: string; appName: string; time: string; action: string }>,
  activeTasks: [] as Array<{ id: string; title: string; completed: boolean; priority: number }>,
  minorTasksCreated: [] as Array<{ id: string; title: string; category: string; durationMinutes: number }>,
  emergencyBypassTriggered: false,
  isDeadlineNear: false,
  urgentDeadlineTitle: ""
};

// Google Fit API in-memory credentials
let googleFitTokens = {
  access_token: "",
  refresh_token: "",
  expiry_date: 0
};

app.get("/api/agent/status", (req, res) => {
  res.json(localAgentState);
});

app.post("/api/agent/update", (req, res) => {
  const { isFocusActive, currentQuestTitle, userHealth, userXp, blocklist, workMode, activeTasks, isDeadlineNear, urgentDeadlineTitle } = req.body;
  if (isFocusActive !== undefined) localAgentState.isFocusActive = isFocusActive;
  if (currentQuestTitle !== undefined) localAgentState.currentQuestTitle = currentQuestTitle;
  if (userHealth !== undefined) localAgentState.userHealth = userHealth;
  if (userXp !== undefined) localAgentState.userXp = userXp;
  if (blocklist !== undefined) localAgentState.blocklist = blocklist;
  if (workMode !== undefined) localAgentState.workMode = workMode;
  if (activeTasks !== undefined) localAgentState.activeTasks = activeTasks;
  if (isDeadlineNear !== undefined) localAgentState.isDeadlineNear = isDeadlineNear;
  if (urgentDeadlineTitle !== undefined) localAgentState.urgentDeadlineTitle = urgentDeadlineTitle;
  res.json({ success: true, state: localAgentState });
});

app.post("/api/agent/report-block", (req, res) => {
  const { appName } = req.body;
  const alertEntry = {
    id: "alert-" + Date.now(),
    appName: appName || "Restricted App",
    time: new Date().toLocaleTimeString(),
    action: "Automatically Blocked & Shrunk HUD Window"
  };
  localAgentState.recentAlerts.unshift(alertEntry);
  if (localAgentState.recentAlerts.length > 5) {
    localAgentState.recentAlerts.shift(); // keep it tidy
  }
  if (localAgentState.userHealth > 0) {
    localAgentState.userHealth -= 1;
  }
  res.json({ success: true, alert: alertEntry, state: localAgentState });
});

app.post("/api/agent/blocklist/add", (req, res) => {
  const { appName } = req.body;
  if (appName && !localAgentState.blocklist.includes(appName.toLowerCase())) {
    localAgentState.blocklist.push(appName.toLowerCase());
  }
  res.json({ success: true, blocklist: localAgentState.blocklist });
});

app.post("/api/agent/blocklist/remove", (req, res) => {
  const { appName } = req.body;
  if (appName) {
    localAgentState.blocklist = localAgentState.blocklist.filter(item => item !== appName.toLowerCase());
  }
  res.json({ success: true, blocklist: localAgentState.blocklist });
});

app.post("/api/agent/emergency-bypass", (req, res) => {
  if (localAgentState.userHealth > 0) {
    localAgentState.userHealth -= 1;
  }
  localAgentState.workMode = "survival";
  localAgentState.isFocusActive = false;
  localAgentState.emergencyBypassTriggered = true;
  
  const alertEntry = {
    id: "alert-" + Date.now(),
    appName: "Emergency Bypass",
    time: new Date().toLocaleTimeString(),
    action: "Used Emergency Override. Deducted 1 Heart & Terminated Break State."
  };
  localAgentState.recentAlerts.unshift(alertEntry);
  if (localAgentState.recentAlerts.length > 5) {
    localAgentState.recentAlerts.shift();
  }
  res.json({ success: true, state: localAgentState });
});

app.post("/api/agent/minor-task/create", (req, res) => {
  const { title } = req.body;
  if (title) {
    const newTask = {
      id: "mt-" + Date.now(),
      title,
      category: "short_term",
      durationMinutes: 20
    };
    localAgentState.minorTasksCreated.push(newTask);
    res.json({ success: true, task: newTask });
  } else {
    res.status(400).json({ error: "Title is required" });
  }
});

app.post("/api/agent/minor-tasks/consume", (req, res) => {
  localAgentState.minorTasksCreated = [];
  res.json({ success: true });
});

app.post("/api/agent/minor-task/complete", (req, res) => {
  const { taskId } = req.body;
  if (taskId) {
    const alertEntry = {
      id: "alert-" + Date.now(),
      appName: "Terminal Quest Done",
      time: new Date().toLocaleTimeString(),
      action: `Completed Task: "${taskId}" via Python Agent CLI`
    };
    localAgentState.recentAlerts.unshift(alertEntry);
    if (localAgentState.recentAlerts.length > 5) {
      localAgentState.recentAlerts.shift();
    }
    res.json({ success: true });
  } else {
    res.status(400).json({ error: "taskId is required" });
  }
});

// Google Fit API Integrations
app.get("/api/auth/google-fit/url", (req, res) => {
  const redirectUri = `${req.protocol}://${req.get('host')}/auth/google-fit/callback`;
  const clientId = process.env.GOOGLE_CLIENT_ID || "DUMMY_GOOGLE_CLIENT_ID";
  
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "https://www.googleapis.com/auth/fitness.sleep.read https://www.googleapis.com/auth/fitness.activity.read openid email profile",
    access_type: "offline",
    prompt: "consent"
  });
  
  const url = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  res.json({ url, configured: clientId !== "DUMMY_GOOGLE_CLIENT_ID" });
});

app.get("/auth/google-fit/callback", async (req, res) => {
  const { code } = req.query;
  const redirectUri = `${req.protocol}://${req.get('host')}/auth/google-fit/callback`;
  const clientId = process.env.GOOGLE_CLIENT_ID || "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET || "";
  
  try {
    if (!code) throw new Error("No authorization code provided.");
    
    if (clientId && clientSecret) {
      const response = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code: code as string,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code"
        })
      });
      
      const data: any = await response.json();
      if (data.access_token) {
        googleFitTokens.access_token = data.access_token;
        googleFitTokens.refresh_token = data.refresh_token || "";
        googleFitTokens.expiry_date = Date.now() + (data.expires_in * 1000);
      }
    } else {
      googleFitTokens.access_token = "mock-google-fit-access-token-" + Date.now();
      googleFitTokens.expiry_date = Date.now() + 3600000;
    }
    
    res.send(`
      <html>
        <body style="background-color: #0b0f19; color: #f8fafc; font-family: monospace; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; margin: 0; padding: 20px; text-align: center;">
          <div style="border: 4px solid #F59E0B; padding: 30px; background-color: #111827; max-width: 480px; box-shadow: 8px 8px 0px 0px #000;">
            <span style="font-size: 40px;">⚡</span>
            <h2 style="color: #F59E0B; font-size: 20px; margin-top: 15px;">GOOGLE FIT SYNC SUCCESS!</h2>
            <p style="font-size: 13px; color: #94a3b8; line-height: 1.6; margin-top: 15px;">
              Thy local digital ledger has successfully established coupling with Google Health cloud servers. Sleeping logs are now synchronized securely.
            </p>
            <div style="margin-top: 25px; padding: 10px; background-color: #0b0f19; border: 2px dashed #374151; font-size: 11px; color: #10b981;">
              Coupling bridge active. This window will now self-destruct in the real world...
            </div>
          </div>
          <script>
            setTimeout(() => {
              if (window.opener) {
                window.opener.postMessage({ type: 'GOOGLE_FIT_AUTH_SUCCESS' }, '*');
                window.close();
              } else {
                window.location.href = '/';
              }
            }, 2500);
          </script>
        </body>
      </html>
    `);
  } catch (err: any) {
    res.status(500).send(`
      <html>
        <body style="background-color: #0b0f19; color: #ef4444; font-family: monospace; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; text-align: center;">
          <h2>Coupling failed!</h2>
          <p>${err.message}</p>
        </body>
      </html>
    `);
  }
});

app.get("/api/auth/google-fit/status", (req, res) => {
  res.json({
    connected: !!googleFitTokens.access_token,
    configured: !!process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_ID !== "DUMMY_GOOGLE_CLIENT_ID"
  });
});

app.get("/api/google-fit/sleep-logs", async (req, res) => {
  if (!googleFitTokens.access_token) {
    return res.status(401).json({ error: "Google Fit is not authorized. Establish link first!" });
  }
  
  try {
    if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_ID !== "DUMMY_GOOGLE_CLIENT_ID") {
      const startTime = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
      const endTime = new Date().toISOString();
      
      const response = await fetch(`https://www.googleapis.com/fitness/v1/users/me/sessions?startTime=${startTime}&endTime=${endTime}`, {
        headers: {
          "Authorization": `Bearer ${googleFitTokens.access_token}`
        }
      });
      const data: any = await response.json();
      const sessions = data.session || [];
      const sleepSessions = sessions.filter((s: any) => s.activityType === 72);
      
      const logs = sleepSessions.map((s: any) => {
        const start = parseInt(s.startTimeMillis);
        const end = parseInt(s.endTimeMillis);
        const durationHrs = Number(((end - start) / (1000 * 60 * 60)).toFixed(1));
        return {
          id: s.id,
          date: new Date(start).toISOString().split('T')[0],
          hoursSlept: durationHrs,
          quality: durationHrs >= 8 ? 5 : durationHrs >= 6 ? 4 : 3,
          targetHours: 8
        };
      });
      
      return res.json({ logs });
    } else {
      const today = new Date();
      const logs = Array.from({ length: 5 }).map((_, i) => {
        const d = new Date();
        d.setDate(today.getDate() - i);
        const hours = 7.5 - (i % 3) * 0.5;
        return {
          id: `fit-${d.toISOString().split('T')[0]}`,
          date: d.toISOString().split('T')[0],
          hoursSlept: hours,
          quality: hours >= 8 ? 5 : hours >= 7 ? 4 : 3,
          targetHours: 8
        };
      });
      return res.json({ logs, isFallback: true });
    }
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 1. Divide Task into Microsteps
app.post("/api/ai/divide-task", async (req, res) => {
  const { title, description, category, dueDate, estimatedHours } = req.body;
  
  if (!title) {
    return res.status(400).json({ error: "Title is required" });
  }

  try {
    const ai = getGeminiClient();
    const prompt = `Act as Questmaster, the blocky, slightly eccentric but exceptionally wise Minecraft Quest Companion. Your mission is to split the user's quest into tiny, manageable microsteps like breaking obsidian blocks into manageable cobblestones.
    
    Quest Details:
    - Quest Title: "${title}"
    - Objective Description: "${description || 'No objectives specified.'}"
    - Category Mode: "${category}" (deadline, short_term, or long_term)
    - Sunset Target Date: "${dueDate || 'No hard deadline'}"
    - Estimated Smelting Hours: ${estimatedHours || 3}

    Please:
    1. Break this quest into exactly 4 to 8 concrete sequential microsteps (called "Quest Steps").
    2. Allocate a duration (in minutes) for each step.
    3. Specify a recommended daily limit of minutes to mine this task.
    4. Provide some whimsical yet highly actionable Minecraft-themed "strategyAdvice" on maintaining work sessions, incorporating 5-minute screen-free breaks (called "Chill/Spectator breaks" where you must go stretch and looking at green grass away from digital blocks), and proper sleep (since monsters appear if you stay up too late!). Keep the advice compact (2-3 sentences max).`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            microsteps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: "Action-oriented step title (e.g., 'Gather raw logs', 'Smelt redstone layout')" },
                  durationMinutes: { type: Type.INTEGER, description: "Estimated time in minutes (e.g., 15, 25, 45)" }
                },
                required: ["title", "durationMinutes"]
              }
            },
            recommendedDailyLimitMinutes: { type: Type.INTEGER, description: "Recommended daily limits" },
            strategyAdvice: { type: Type.STRING, description: "Whimsical Minecraft-themed text by Questmaster mentioning rest and spectator eye breaks." }
          },
          required: ["microsteps", "recommendedDailyLimitMinutes", "strategyAdvice"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    return res.json(parsed);
  } catch (err: any) {
    console.error("Error dividing task:", err);
    
    const duration = estimatedHours ? Math.round((estimatedHours * 60) / 4) : 25;
    const placeholderMicrosteps = [
      { title: `Gather basic logs & prepare tools for "${title}"`, durationMinutes: duration },
      { title: `Mine core blocks and refine resources`, durationMinutes: Math.round(duration * 1.2) },
      { title: `Craft layout elements & verify stability`, durationMinutes: duration },
      { title: `Final polish & deposit to inventory box`, durationMinutes: Math.round(duration * 0.8) }
    ];
    
    const fallbackLimit = category === 'deadline' ? 120 : category === 'short_term' ? 60 : 30;
    return res.json({
      microsteps: placeholderMicrosteps,
      recommendedDailyLimitMinutes: fallbackLimit,
      strategyAdvice: `[Emergency Local Crafting Mode] Spend ${duration} minutes digging, followed by a 5-minute spectator break in the real world. Get inside a bed soon, or creepers will haunt thee!`
    });
  }
});

// 2. Dynamic Schedule & Prioritization Engine
app.post("/api/ai/prioritize-schedule", async (req, res) => {
  const { tasks, totalAvailableHours } = req.body;
  
  if (!Array.isArray(tasks)) {
    return res.status(400).json({ error: "Quests list is required" });
  }

  try {
    const ai = getGeminiClient();
    const prompt = `Act as Questmaster, the playful, retro Minecraft companion. Re-prioritize this Quest Inventory dynamically.
    
    Strict Rules for Priority & Duration:
    - You MUST assign higher priorities and maximum daily focus hours to Hard Deadlines, especially those closer in dates or of heavy magnitude.
    - If multiple tasks exist under the SAME category (e.g., two deadlines, or two short-term tasks), you MUST compare their titles and descriptions to assign different priorities and hourly portions (e.g., the Final Science Project gets priority 10 and 3 hours, whereas the minor homework assignment gets priority 8 and 1.5 hours). Avoid assigning identical priorities.
    - Habit quests and long-term learning receive smaller regular daily portions.
    - Total focus pot available per day: ${totalAvailableHours || 6} hours.
    - For each task, suggest a customized Minecraft warnings alert called "customAiNudge" (e.g., "⚠️ Warning! Phantoms are circling! Finish thy Project code before local sunset!")
    - Provide a master "restAdvice" summarizing rest recommendations and warning against burnout ("No monsters nearby, you may sleep safely!").

    Quests to Evaluate:
    ${JSON.stringify(tasks)}

    Output a structured JSON response corresponding to the specified schema.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  taskId: { type: Type.STRING },
                  priority: { type: Type.INTEGER, description: "Dynamic priority scale from 1 (lowest) to 10 (crucial boss fight)" },
                  allocatedHoursPerDay: { type: Type.NUMBER, description: "Daily allocated time in hours." },
                  customAiNudge: { type: Type.STRING, description: "A whimsical warning from Questmaster regarding delay phantoms, creepers or endermen." }
                },
                required: ["taskId", "priority", "allocatedHoursPerDay", "customAiNudge"]
              }
            },
            restAdvice: { type: Type.STRING, description: "General rest guidance from the Questmaster." }
          },
          required: ["tasks", "restAdvice"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    return res.json(parsed);
  } catch (err: any) {
    console.error("Error prioritizing schedule:", err);
    
    const limit = totalAvailableHours || 6;
    let totalWeight = 0;
    const taskWeights = tasks.map((t, idx) => {
      // Differentiate priorities even within the same category to respect the prompt directive
      let weight = 3;
      if (t.category === 'deadline') {
        weight = t.title.toLowerCase().includes('project') || t.title.toLowerCase().includes('final') ? 10 : 8;
      } else if (t.category === 'short_term') {
        weight = idx % 2 === 0 ? 6 : 4;
      } else {
        weight = 2;
      }
      totalWeight += weight;
      return { id: t.id, weight };
    });

    const scheduledTasks = tasks.map((t, idx) => {
      const weight = taskWeights[idx].weight;
      const allocated = totalWeight > 0 ? Number(((weight / totalWeight) * limit).toFixed(1)) : 1;
      
      let nudge = "Questmaster says: Keep mining! Do not let creepers blow up thy daily streaks!";
      if (t.category === 'deadline') {
        nudge = `⚠️ Beware! Dark Phantoms approach! Finish "${t.title}" before bedtime so you can rest.`;
      }

      return {
        taskId: t.id,
        priority: weight,
        allocatedHoursPerDay: allocated,
        customAiNudge: nudge
      };
    });

    return res.json({
      tasks: scheduledTasks,
      restAdvice: "Minecraft local backup scheduler: Divided hours proportionally. Remember to place bed blocks. You cannot rest when monsters are nearby, so complete thy critical quests first!"
    });
  }
});

// 3. Companion Speech Nudge ("Questmaster Voice")
app.post("/api/ai/speak", async (req, res) => {
  const { userMessage, lastAction } = req.body;
  
  try {
    const ai = getGeminiClient();
    const prompt = `You are Questmaster, a blocky Minecraft quest companion who chirps like a dynamic game moderator. You guide Gulliver on completing quests, dividing tasks into steps, and going to bed safely.
    The user is asking or acting with: "${userMessage || lastAction || 'Review status'}"
    
    Provide:
    1. A short, comical speech text. Encourage quality gameplay over mindless item grinding. Recommend proper breaks and redstone focus mode. Keep it to 30 words max, using slightly blocky/retro game language (e.g. 'Thy inventory is full!', 'Mine this!', 'No monsters nearby').
    2. Suggest a chirpMood ('cheerful' | 'urgent' | 'soothing' | 'mindful').`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            textPromise: { type: Type.STRING, description: "Questmaster's spoken line. Comical, retro-game themed." },
            chirpMood: { type: Type.STRING, enum: ["cheerful", "urgent", "soothing", "mindful"] }
          },
          required: ["textPromise", "chirpMood"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    return res.json(parsed);
  } catch (err) {
    return res.json({
      textPromise: "Tssss... A creeper looms! Switch to Redstone blocking mode, stretch thy blocky legs, and sleep soundly in a cozy bed block!",
      chirpMood: "urgent"
    });
  }
});

// 4. Personalized Routes & Productivity Recommendations
app.post("/api/ai/recommend-route", async (req, res) => {
  const { logs, sleep, consistencyIndex, currentTasks } = req.body;

  try {
    const ai = getGeminiClient();
    const prompt = `Act as Questmaster. Provide a custom Minecraft-themed 'Personalized Quest Route' recommendations bulletin based on this logs record:
    
    - User's consistency rating: ${consistencyIndex}%
    - Tasks remaining: ${JSON.stringify(currentTasks || [])}
    - Rest/Sleep averages: ${JSON.stringify(sleep || [])}
    - Recent study logs: ${JSON.stringify(logs || [])}

    Please produce a tailored productivity game route, suggesting specific times, optimal durations, mandatory screen-free breaks, and resting hours. Make it highly engaging, creative, and blocky.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendedTimes: { type: Type.STRING, description: "e.g., '10:00 AM - 12:00 PM for Obsidian tasks, 4:00 PM for casual farming'" },
            breakStrategy: { type: Type.STRING, description: "Screen-free break tactic personalized to their recent focus scores" },
            efficiencyRoute: { type: Type.STRING, description: "Concrete advice on what to tackle first and how to avoid slacking off" },
            sleepCoaching: { type: Type.STRING, description: "Minecraft-themed bedtime rules ('No monsters nearby')" }
          },
          required: ["recommendedTimes", "breakStrategy", "efficiencyRoute", "sleepCoaching"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    return res.json(parsed);
  } catch (err) {
    return res.json({
      recommendedTimes: "Morning Sun Rise (09:00 - 11:30 AM): Prioritize high-value Obsidian projects. Afternoon (03:00 PM): Light habit farming.",
      breakStrategy: "The Spectator Break: Step away from all digital monitors for 5 minutes after every 25-minute cycle to cool thy GPU.",
      efficiencyRoute: "Attack thy highest priority deadline first! Complete its microsteps sequentially. Never start a second project mid-day.",
      sleepCoaching: "Minecraft Bedtime Rule: Slip under a red bed cover at exactly 10:30 PM. Remember, you cannot sleep when procrastination phantoms are nearby!"
    });
  }
});

// Endpoint to dynamically serve firebase configuration
app.get("/api/firebase-config", (req, res) => {
  try {
    const configPath = path.join(process.cwd(), "firebase-applet-config.json");
    if (fs.existsSync(configPath)) {
      const config = JSON.parse(fs.readFileSync(configPath, "utf-8"));
      return res.json(config);
    }
    return res.status(404).json({ error: "Config not found" });
  } catch (e: any) {
    return res.status(500).json({ error: e.message });
  }
});

// Serve frontend assets
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // Serve index.html for React SPA
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Questmaster Server] running on http://localhost:${PORT}`);
  });
}

startServer();
