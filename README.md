# 🏰 Questmaster AI: Judges' Evaluation Guide & Technical Document
> **An AI-powered, Minecraft-themed hybrid productivity companion.**
> *A comprehensive evaluation document detailing product vision, features, architectures, and step-by-step interactive testing guides.*

---

## 🛡️ Problem Statement Selected

### **The Crisis of Digital Burnout & Focus Fragmentation**
In today’s hyper-connected academic and professional environments, users face three major psychological and physiological hurdles:
1.  **Workflow Over-commitment**: Complex, long-term tasks are daunting. Users delay starting because they cannot easily chunk large objectives into manageable, micro-actions.
2.  **Digital Distraction Loops**: Distractions (social media, gaming clients, chat apps) are just one click away. Traditional productivity software operates in a sandbox—unable to actively shield the operating system, prevent access to distractions, or hold the user physically accountable.
3.  **Disconnected Health & Energy Levels**: Workloads are scheduled in isolation from physical wellness. Traditional tools ignore critical physiological indicators—especially **sleep quality and duration**—leading to burnout when trying to maintain focus while physically depleted.

Traditional todo apps are boring, static lists that fail to engage the user's attention, safeguard their focus window, or respect their physical rest limits.

---

## 🚀 Solution Overview

**Questmaster** bridges the gap between gamified engagement, active digital shielding, and physical recovery. It turns dry, stressful responsibilities into **Minecraft-themed Quests**, combining high-fidelity gaming mechanics, advanced generative AI scheduling, deep Google Workspace calendaring, **Google Fit sleep and health tracking**, and a **native Python companion process-monitoring agent**.

By pairing a responsive web dashboard with a lightweight, background process-killing OS daemon, Questmaster guarantees that:
*   Large tasks are automatically and intelligently mined into structured sub-steps using **Gemini**.
*   Work sessions are strictly safeguarded by terminating blacklisted software at the OS level.
*   Focus status, stats, and health bars are kept visible at all times via a borderless, always-on-top translucent desktop HUD.
*   Physical health is connected to gameplay: Steve's in-game hearts and recovery depend on daily sleep cycles fetched from **Google Fit**.
*   User progress and quest history are permanently synchronized to the cloud with **Firebase Auth & Firestore**.

---

## ⚙️ Key Features

### 🟢 A. Adaptive Game Modes
*   **Survival Mode (Standard)**: Standard productivity loops with interactive sub-steps, XP streak increments, and customizable focus/break intervals.
*   **Hardcore Mode (High Stakes)**: Designed for ultimate accountability. If the focus timer is canceled, or if the companion Python agent detects a forbidden background process, **Steve loses 1 Heart (❤️❤️❤️)**. Reaching `0 HP` locks down the session with a full-screen "Wasted" recovery overlay.
*   **Creative Mode (Relaxed Planning)**: Timers are suspended. Users focus on high-level brainstorming, blueprint mapping, and letting Gemini AI dynamically re-prioritize and organize backlogs without performance pressure.
*   **Spectator Mode (Digital Cooldown)**: Activated during mandatory break intervals or rest periods. The main web dashboard restricts user interaction, and the local HUD expands, acting as a block to prevent immediate workspace re-entry.
*   **Sleeping Mode (Rest Coaching)**: Includes a retro Minecraft bed interface where users log sleep duration and rest quality, coupled with live **Google Fit Sleep Log Sync** to automate physical rest integration. The Gemini engine evaluates sleep logs to suggest tailored sleep coaching routines.

### 🧠 B. Generative AI "Quest Mining"
*   **Atomic Task Decomposition**: Users input complex, open-ended tasks (e.g. *"Develop an Express web application"*). Gemini parses the objective and breaks it down into structured *Microsteps* with estimated individual execution times.
*   **Minecraft-themed AI Nudges**: Generates contextual, witty Minecraft-themed productivity suggestions (e.g., *"Steve says: Beware of burnout Phantoms! Take a break block before mining deeper into thy paperwork."*).

### 📅 C. Secure Google Calendar Synchronization
*   **Quest Event Forger**: Syncs selected deadlines and quests straight into your Google Calendar as structured, time-blocked agenda items.
*   **Interactive Confirmation Dialog**: Displays a themed Minecraft summary of the synchronization payload, ensuring full transparency before forging events onto the user's schedule.

### ⚡ D. Google Fit Health Sync
*   **Sleep Coupling**: Links the user's Google Fit account to dynamically synchronize actual physical sleep intervals.
*   **Stamina & Heart Regeneration**: Pulling actual rest records from the Google Fit rest database regenerates Steve's lost hearts in Hardcore Mode—rewarding real-world physical recuperation with direct in-game survival stamina.

### ☁️ E. Firebase Real-Time Cloud Sync
*   **Durable Data Persistence**: Autosaves tasks, completed microsteps, avatar hearts, user scores, consistency index multipliers, and custom process blocklists.
*   **Google Auth integration**: Keeps progress permanently linked to your Google accounts safely and securely.

### 🛑 F. The Redstone App Blocker (Local Companion Daemon)
*   **Process Monitor**: Uses a companion Python script to monitor running OS processes and terminate restricted applications (such as Steam, Discord, Chrome, or Spotify) in real-time.
*   **Borderless Floating HUD**: Renders a floating, always-on-top, translucent Tkinter window keeping current quests and active Minecraft hearts visible in the corner of your screen as you work.
*   **Command Line Console**: Allows full, direct control of your quests (`add`, `complete`, `list`, `blockadd`) from your terminal window, communicating with the web server.

---

## 💻 Technologies Used

*   **Vite + React 18**: Provides high-performance module loading, dynamic rendering, and responsive state synchronization.
*   **Tailwind CSS**: Modern utility styling backed by custom retro font alignments (`font-pixel` / `font-retro`) to ensure Minecraft-faithful aesthetics.
*   **Framer Motion (`motion/react`)**: Executes seamless 60fps item inventory sliders, heart shake events, and smooth UI transitions.
*   **Express & Node.js**: Powers the full-stack server running behind Cloud Run, handling server-side secure operations and serving the static app.
*   **Python 3**: Runs the companion local daemon on the user's operating system.
*   **psutil**: Native cross-platform library facilitating reliable, fast process discovery and termination.
*   **Tkinter**: Standard Python GUI toolkit configured to render a borderless, always-on-top, semi-transparent window.

---

## ☁️ Google Technologies Utilized

1.  **Gemini API (using `@google/genai` SDK)**: Powered by Gemini Flash, the app leverages structured JSON schema returns (`Type.OBJECT`) to generate robust, predictable task trees, coaching hints, and customized calendar agenda parameters.
2.  **Google Fit REST API**: Syncs authenticated daily sleeping profiles, enabling direct integration of physical health metrics with in-game state mechanics.
3.  **Google Calendar REST API**: Connects directly with Google Workspace services to write agenda items, create calendar descriptions, and sync productivity tasks.
4.  **Firebase Authentication**: Implements clean Google OAuth login popups on the frontend, allowing secure workspace pairing.
5.  **Firebase Firestore NoSQL Database**: Real-time cloud-persisted storage that syncs live updates across the browser and database instantly.
6.  **Google Cloud Run**: Fully-managed container execution environment providing low-latency server-side operations.

---

## 🧭 Setup, Local Agent Deployment & Run Instructions

### Prerequisite Checklist
*   Node.js (v18 or higher)
*   Python 3 (with `pip` installed)

### 🏃 Step 1: Start the Web App
1.  In the main project root, install Node dependencies:
    ```bash
    npm install
    ```
2.  Boot up the development and API proxy server:
    ```bash
    npm run dev
    ```
3.  The console will bind to `http://localhost:3000`. Open this in your browser to view the interactive Minecraft dashboard.

### 🐍 Step 2: Spin up the Local Companion (Choose Option A or B)

Because modern web browsers operate in secure sandboxes to protect your system, a web page cannot execute native code or read/kill background processes on your local OS without your choice. We provide two seamless, zero-friction paths:

#### 🟢 Option A: Zero-Setup Browser Simulator (No Downloads Needed!)
*   If you or the judges wish to review all process-blocking, heart-loss, and screen-shake features instantly without downloading any scripts, we have built a **Live Desktop Simulator** directly into the web dashboard!
*   Simply click the **DISCORD**, **SPOTIFY**, or **CHROME** buttons under the **"TEST INSTANT NATIVE BLOCKERS"** widget.
*   *Observe*: Steve instantly plays a Minecraft "Hurt" sound, the screen shakes violently, a native-styled alert populates, and Steve loses a heart!

#### 📦 Option B: Zero-Console Standalone Executable (1-Click Launch)
If you want to run the real desktop overlay HUD and background process shield on your machine without installing Python packages or typing terminal command lines, you can compile the script into a native single-file executable using **PyInstaller**:
1.  Install dependencies:
    ```bash
    pip install pyinstaller psutil
    ```
2.  Assemble the script into a borderless, background-running standalone application:
    ```bash
    pyinstaller --onefile --noconsole questmaster_local_agent.py
    ```
3.  *Watch the magic happen*: Under your newly generated `dist/` folder, a standalone executable (`questmaster_local_agent.exe` on Windows or `questmaster_local_agent` binary on macOS/Linux) is now ready. 
4.  Simply **double-click** the icon to run it instantly! Steve's live HUD will immediately anchor to the top-right of your screen, monitoring background distraction lists in real-time without ever launching a command terminal window! To close, double-click the HUD and click the "Exit HUD" shield.

---

## 🏆 Curated Test Scenarios for Judges

Follow these 6 interactive paths to experience the complete engineering loop of Questmaster:

### ⚔️ Scenario A: Forging a Custom Quest (AI Divide)
1.  Go to the **Quest Book** panel on the web interface.
2.  Type a daunting task in the input box, such as: `"Write 5000 words for my machine learning thesis paper"`.
3.  Choose a Category (e.g. **Deadline**) and hit the **Mine with Gemini AI (Divide)** button.
4.  *Observe*: The interface plays a mining sound effect while Gemini analyzes the task context, breaks it down into structured microsteps (e.g., "Outline introduction", "Compile reference list", "Draft methodology"), estimates precise completion durations, and writes a personalized Minecraft "nudge" warning you of burnout phantoms.

### 🛑 Scenario B: Redstone Focus Gate (Native App Blocking)
1.  In the **Blocklist** widget in the web UI, add a process you have installed on your system (e.g. `"discord"`, `"spotify"`, or `"chrome"`).
2.  Click **Initiate Focus Mode** to ignite the Redstone repeaters.
3.  Now, launch that application on your computer (e.g. open your local Discord client).
4.  *Observe*: Within 3 seconds, the local Python Agent intercepts the forbidden process, **kills it instantly**, sends native desktop system sounds/notifications, and reports the breach back to the Web Server. The web UI will shake, playing a Minecraft "Hurt" sound, and deduct a heart!

### 💀 Scenario C: Hardcore Mode Accountability
1.  Toggle your Work Mode to **Hardcore Mode** using the selectors.
2.  *Observe*: The Web App and the floating desktop HUD switch to a Crimson theme, styled with skulls and labeled **💀 HARDCORE BOSS!**
3.  Fail a focus session, cancel a timer prematurely, or trigger a blocklist process violation.
4.  *Observe*: Steve's hearts deplete. If your health reaches `0 HP`, a full-screen dynamic overlay warns you that you have been vanquished, preventing normal interface access until you trigger a recovery challenge.

### 📅 Scenario D: Calendar Sync (Safe Data Forging)
1.  Click the **Google Sign In** button to authenticate (or fall back to high-fidelity Sandbox Simulator Mode).
2.  Click the calendar icon (📅) next to any active Quest in your ledger.
3.  *Observe*: An interactive Minecraft modal prompts you to confirm. It lists the exact title, due dates, and structural agenda microsteps that will be written.
4.  Click **Forge Event**. The applet contacts Google APIs and schedules the timeblock directly into your primary Google Calendar!

### 🛌 Scenario E: Google Fit Sleep Integration
1.  Navigate to the **Sleeping Mode** panel on the dashboard (represented by Steve's Bed).
2.  Click the **Link Google Fit Health Sync** button. Once authenticated (or using the local high-fidelity sandbox fallback simulation), click **Pull Google Fit Sleep Logs**.
3.  *Observe*: The dashboard triggers a request fetching sleep metrics and duration. The values appear inside your active rest charts, and Steve recovers lost hearts—connecting real-world physical health dynamically with in-game mechanics.

### ☁️ Scenario F: Persistent Firebase Cloud Syncing
1.  Sign in using the **Connect Cloud Db** button at the top header of the application.
2.  Create some custom quests, check off some microsteps, or alter your consistency score.
3.  Refresh your browser window or load the application in a new session.
4.  *Observe*: Upon loading, the app connects to Firebase Firestore, successfully fetches your synced database values, and displays a notification: `🔥 [FIREBASE] Sync complete! Thy quests and gear are synchronized from the cloud database!`

---
   ### Heavy lifting done by Google AI studio,upon incessant whipping by a human

---
