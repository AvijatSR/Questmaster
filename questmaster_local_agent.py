#!/usr/bin/env python3
"""
========================================================================
🛡️ QUESTMASTER DEVICE-SPECIFIC LOCAL AGENT
========================================================================
This Python Companion executes native system processes that the closed 
Web Browser Sandbox cannot run on its own!

Core Capabilities:
1. 🛑 NATIVE APP BLOCKER: Scans running background processes (via optional psutil).
   If you open a distraction (Discord, Steam, Chrome, Spotify, etc.) during 
   "Spectator Mode" or "Hardcore Focus", the script terminates/flags it.
2. 📳 EXTERNAL DESKTOP NOTIFICATIONS: Sends native desktop sound alerts
   using Python notifications hooks.
3. 🖼️ DRAW OVER OTHER APPS (HUD): Generates an elegant, semi-transparent
   always-on-top floating Tkinter HUD displaying Steve's hearts (❤️❤️❤️) 
   and the ongoing quest!
4. 🛰️ REACT DIRECT SYNC: Synchronizes with your live web app instance API!

Usage Instructions:
- Install dependencies:  pip install psutil
- Run: python questmaster_local_agent.py
========================================================================
"""

import os
import sys
import time
import json
import tkinter as tk
from tkinter import messagebox
import urllib.request
import urllib.parse
import urllib.error
import ssl
from threading import Thread

# Try importing psutil for process monitoring, fallback gracefully
try:
    import psutil
except ImportError:
    psutil = None
    print("[WARN] psutil not installed. Process scanning is limited. Run 'pip install psutil' for full App Blocking!")

# Configuration - Change to your specific deployed/dev app URL
APP_URL = "https://ais-dev-7vzkbg5uem5wvynz2hjtr2-1058968971215.asia-southeast1.run.app"
API_STATUS_URL = f"{APP_URL}/api/agent/status"
API_REPORT_URL = f"{APP_URL}/api/agent/report-block"

DEFAULT_BLOCKLIST = ["discord", "steam", "riotclient", "epicgames", "spotify", "chrome", "firefox"]

class QuestmasterLocalAgent:
    def __init__(self):
        self.is_focus_active = False
        self.current_quest = "Awaiting Quest Sync..."
        self.user_health = 3
        self.user_xp = 100
        self.work_mode = "survival"
        self.blocklist = DEFAULT_BLOCKLIST.copy()
        
        # Overlay break toggler
        self.is_fullscreen_break = False
        self.reminder_root = None
        
        print("\n\t==========================================")
        print("\t🏰 QUESTMASTER NATIVE COMPANION INTIATED")
        print(f"\tLinked Host: {APP_URL}")
        print("\t==========================================\n")
        
        # Build Overlay Tkinter UI
        self.setup_overlay_hud()
        
        # Start server-sync background thread
        self.running = True
        self.sync_thread = Thread(target=self.background_sync_loop, daemon=True)
        self.sync_thread.start()
        
        # Start minor task CLI command center thread
        self.cli_thread = Thread(target=self.cli_loop, daemon=True)
        self.cli_thread.start()

    def update_urgent_deadline_banner(self, is_near, title):
        """Creates or destroys an always-on-top borderless urgent reminder banner at the top of the desktop screen"""
        if is_near and title:
            # We need to run UI updates on the main thread safely
            def create_banner():
                if self.reminder_root is None:
                    try:
                        self.reminder_root = tk.Toplevel(self.root)
                        self.reminder_root.title("Urgent Quest Warning")
                        self.reminder_root.overrideredirect(True)
                        self.reminder_root.attributes("-topmost", True)
                        
                        # Crimson Red/Gold warning theme
                        bg_col = "#7F1D1D" # Dark red
                        border_col = "#F59E0B" # Gold
                        self.reminder_root.configure(bg=bg_col, highlightbackground=border_col, highlightthickness=3)
                        
                        # Layout
                        self.lbl_rem_text = tk.Label(
                            self.reminder_root,
                            text=f"⚠️ URGENT QUEST DEADLINE APPROACHING: \"{title}\" ⚔️",
                            font=("Courier", 11, "bold"),
                            bg=bg_col,
                            fg="#FEF08A", # Soft Yellow
                            padx=15,
                            pady=10
                        )
                        self.lbl_rem_text.pack(fill="both", expand=True)
                        
                        # Position centered at the very top of the screen
                        s_width = self.reminder_root.winfo_screenwidth()
                        banner_w = 640
                        banner_h = 42
                        x_pos = (s_width - banner_w) // 2
                        y_pos = 10 # 10px from top
                        self.reminder_root.geometry(f"{banner_w}x{banner_h}+{x_pos}+{y_pos}")
                    except Exception as e:
                        print(f"⚠️ [BANNER ERROR] Failed to create banner: {e}")
                else:
                    # Just update the text if title changed
                    try:
                        self.lbl_rem_text.config(text=f"⚠️ URGENT QUEST DEADLINE APPROACHING: \"{title}\" ⚔️")
                    except Exception:
                        pass
            
            try:
                self.root.after(0, create_banner)
            except Exception:
                pass
        else:
            def destroy_banner():
                if self.reminder_root is not None:
                    try:
                        self.reminder_root.destroy()
                    except Exception:
                        pass
                    self.reminder_root = None
            try:
                self.root.after(0, destroy_banner)
            except Exception:
                pass

    def setup_overlay_hud(self):
        """Creates a beautiful frameless Minecraft-themed floating HUD overlay"""
        self.root = tk.Tk()
        self.root.title("Questmaster HUD")
        
        # Frameless and translucent always-on-top window
        self.root.overrideredirect(True)
        self.root.attributes("-topmost", True)
        
        # Styling parameters
        self.bg_color = "#0B0F19"      # Rich slate dark
        self.border_color = "#334155"  # Slate 700
        self.text_color = "#F8FAFC"    # Crisp off-white
        
        self.root.configure(bg=self.bg_color, highlightbackground=self.border_color, highlightthickness=3)
        
        # Dragging support
        self.root.bind("<Button-1>", self.on_drag_start)
        self.root.bind("<B1-Motion>", self.on_drag_motion)
        
        # 1. NORMAL HUD FRAME
        self.hud_frame = tk.Frame(self.root, bg=self.bg_color)
        
        # Header title
        self.lbl_title = tk.Label(
            self.hud_frame, 
            text="🛡️ QUESTMASTER CORE", 
            font=("Courier", 10, "bold"), 
            bg=self.bg_color, 
            fg="#F59E0B" # Yellow accent
        )
        self.lbl_title.pack(pady=(6, 2), padx=12)
        
        # Quest text
        self.lbl_quest = tk.Label(
            self.hud_frame, 
            text=self.current_quest, 
            font=("Courier", 9), 
            bg=self.bg_color, 
            fg=self.text_color,
            wraplength=220,
            justify="center"
        )
        self.lbl_quest.pack(pady=4, padx=12)
        
        # Hearts visual indicator
        self.lbl_health = tk.Label(
            self.hud_frame, 
            text="❤️❤️❤️ Status Level", 
            font=("Courier", 10, "bold"), 
            bg=self.bg_color, 
            fg="#EF4444" # Red
        )
        self.lbl_health.pack(pady=(2, 6), padx=12)
        
        # Double click to minimize HUD
        self.hud_frame.bind("<Double-Button-1>", self.toggle_compact_mode)
        self.root.bind("<Double-Button-1>", self.toggle_compact_mode)
        
        # 2. BREAK OVERLAY FRAME
        self.break_frame = tk.Frame(self.root, bg="#1E1B4B") # Rich Indigo 900
        
        self.lbl_break_title = tk.Label(
            self.break_frame,
            text="🚫 DIGITAL BREAK TIME!",
            font=("Courier", 20, "bold"),
            bg="#1E1B4B",
            fg="#FCD34D" # Amber 300
        )
        self.lbl_break_title.pack(pady=(120, 10))
        
        self.lbl_break_desc = tk.Label(
            self.break_frame,
            text="Thy spectator cooldown is active. Rest thy eyes!\nLook at green grass in the offline world.",
            font=("Courier", 13),
            bg="#1E1B4B",
            fg="#E2E8F0"
        )
        self.lbl_break_desc.pack(pady=20, padx=40)
        
        self.btn_bypass = tk.Button(
            self.break_frame,
            text="⚡ EMERGENCY BYPASS (Deducts 1 Heart)",
            font=("Courier", 11, "bold"),
            bg="#EF4444",
            fg="white",
            activebackground="#DC2626",
            activeforeground="white",
            relief="flat",
            borderwidth=4,
            padx=10,
            pady=6,
            command=self.trigger_emergency_bypass
        )
        self.btn_bypass.pack(pady=30)
        
        # Pack normal HUD initially
        self.hud_frame.pack(fill="both", expand=True)
        self.compact = False
        
        # Position in top-right of screen
        self.screen_width = self.root.winfo_screenwidth()
        self.screen_height = self.root.winfo_screenheight()
        
        self.window_width = 240
        self.window_height = 95
        self.root.geometry(f"{self.window_width}x{self.window_height}+{self.screen_width - self.window_width - 30}+60")

    def toggle_compact_mode(self, event=None):
        """Dribbling HUD between full info and invisible-compact bar"""
        if self.work_mode == "spectator":
            return # Full screen cannot be compacted
            
        if not self.compact:
            self.lbl_quest.pack_forget()
            self.lbl_health.pack_forget()
            self.root.geometry("240x40")
            self.lbl_title.config(text="🛡️ COG LINK (Active)")
            self.compact = True
        else:
            self.lbl_title.config(text="🛡️ QUESTMASTER CORE")
            self.lbl_quest.pack(pady=4, padx=12)
            self.lbl_health.pack(pady=(2, 6), padx=12)
            self.root.geometry("240x95")
            self.compact = False

    def on_drag_start(self, event):
        self.x = event.x
        self.y = event.y

    def on_drag_motion(self, event):
        if self.is_fullscreen_break:
            return # Cannot drag full screen lock
        deltax = event.x - self.x
        deltay = event.y - self.y
        x = self.root.winfo_x() + deltax
        y = self.root.winfo_y() + deltay
        self.root.geometry(f"+{x}+{y}")

    def trigger_emergency_bypass(self):
        """Deducts 1 heart and closes the break screen via API"""
        if messagebox.askyesno("Emergency Bypass", "Are you sure? Bypassing will deduct 1 Heart and register an infraction!"):
            try:
                url = f"{APP_URL}/api/agent/emergency-bypass"
                res = self.fetch_json(url, method="POST")
                print("⚡ [BYPASS] Emergency Bypass request submitted. 1 heart deducted.")
                state = res.get("state", {})
                self.user_health = state.get("userHealth", self.user_health)
                self.work_mode = state.get("workMode", "survival")
                self.is_focus_active = False
                self.desktop_notification("🛡️ OVERRIDE", "Emergency break bypass activated. 1 Heart deducted.")
                self.apply_mode_transitions()
            except Exception as e:
                print(f"🛰️ [BYPASS ERROR] Failed to send emergency bypass: {e}")

    def apply_mode_transitions(self):
        """Applies layout changes dynamically based on work mode"""
        if self.work_mode == "spectator":
            if not self.is_fullscreen_break:
                print("🚫 [BREAK] Digital break started. Setting full screen lock.")
                self.hud_frame.pack_forget()
                self.break_frame.pack(fill="both", expand=True)
                self.root.attributes("-fullscreen", True)
                self.is_fullscreen_break = True
        else:
            if self.is_fullscreen_break:
                print("🛡️ [HUD] Break over. Restoring small overlay HUD.")
                self.break_frame.pack_forget()
                self.hud_frame.pack(fill="both", expand=True)
                self.root.attributes("-fullscreen", False)
                self.is_fullscreen_break = False
                self.root.geometry(f"{self.window_width}x{self.window_height}+{self.screen_width - self.window_width - 30}+60")
            
            # Apply Hardcore Mode visually
            if self.work_mode == "hardcore":
                self.lbl_title.config(text="💀 HARDCORE BOSS!", fg="#EF4444")
                self.lbl_quest.config(fg="#FCD34D")
                if not self.compact:
                    self.root.geometry(f"{self.window_width}x115")
                    self.root.configure(highlightbackground="#EF4444", highlightthickness=4)
            else:
                self.lbl_title.config(text="🛡️ QUESTMASTER CORE", fg="#F59E0B")
                self.lbl_quest.config(fg=self.text_color)
                if not self.compact:
                    self.root.geometry(f"{self.window_width}x95")
                self.root.configure(highlightbackground=self.border_color, highlightthickness=3)

    def desktop_notification(self, title, message):
        """Trigger native notification command based on operating system"""
        print(f"🔔 [NOTIFY] {title}: {message}")
        if sys.platform == "darwin": # macOS
            os.system(f"osascript -e 'display notification \"{message}\" with title \"{title}\" sound name \"Hero\"'")
        elif sys.platform == "win32": # Windows
            try:
                from win10toast import ToastNotifier
                toaster = ToastNotifier()
                toaster.show_toast(title, message, duration=5, threaded=True)
            except Exception:
                pass
        else: # Linux
            os.system(f"notify-send \"{title}\" \"{message}\"")

    def scan_and_terminate_blocked_processes(self):
        """Scans local operating system processes and intercepts blocklisted utilities"""
        if not psutil:
            return
            
        for proc in psutil.process_iter(['name', 'pid']):
            try:
                name_lower = proc.info['name'].lower()
                for blocked in self.blocklist:
                    if blocked in name_lower:
                        print(f"🛑 [ALERT] Unlawful process detected! Intercepting: '{name_lower}' (PID: {proc.info['pid']})")
                        self.trigger_remote_alert(blocked)
                        proc.terminate()
                        self.desktop_notification(
                            "🛡️ QUESTMASTER BLOCK OUT!",
                            f"Focus gate closed. Automatically closed: {proc.info['name']}"
                        )
                        break
            except (psutil.NoSuchProcess, psutil.AccessDenied, psutil.ZombieProcess):
                pass

    def fetch_json(self, url, method='GET', payload=None):
        """Robust helper to fetch JSON from API with standard browser headers, SSL bypass, and detailed diagnostics"""
        ctx = ssl.create_default_context()
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
        
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36',
            'Accept': 'application/json, text/plain, */*'
        }
        
        data_bytes = None
        if payload is not None:
            data_bytes = json.dumps(payload).encode('utf-8')
            headers['Content-Type'] = 'application/json'
            
        req = urllib.request.Request(url, data=data_bytes, headers=headers, method=method)
        
        try:
            with urllib.request.urlopen(req, timeout=4, context=ctx) as response:
                raw_body = response.read()
                try:
                    body_str = raw_body.decode('utf-8')
                except UnicodeDecodeError:
                    body_str = raw_body.decode('latin-1', errors='replace')
                
                trimmed_body = body_str.strip()
                if trimmed_body.startswith("<") or "html" in response.getheader('Content-Type', '').lower():
                    snippet = trimmed_body[:180].replace('\n', ' ')
                    raise ValueError(
                        f"Expected JSON but received an HTML response instead (HTTP {response.status}). "
                        f"Response snippet: {snippet}..."
                    )
                
                if not trimmed_body:
                    raise ValueError("Received an empty response from the server.")
                
                return json.loads(trimmed_body)
        except urllib.error.HTTPError as e:
            try:
                error_body = e.read().decode('utf-8', errors='ignore')[:180].strip().replace('\n', ' ')
            except Exception:
                error_body = "None"
            raise ConnectionError(f"HTTP {e.code} Error: {e.reason}. Server message: {error_body}")
        except urllib.error.URLError as e:
            raise ConnectionError(f"Network Connection Failed: {e.reason}")
        except json.JSONDecodeError as e:
            raise ValueError(f"Failed to parse JSON response from server: {e}")

    def trigger_remote_alert(self, app_name):
        """Sends block details back to Cloud API in order to trigger layout visual effects in React iframe!"""
        try:
            res_data = self.fetch_json(API_REPORT_URL, method='POST', payload={"appName": app_name.capitalize()})
            state = res_data.get("state", {})
            self.user_health = state.get("userHealth", self.user_health)
        except Exception as e:
            print(f"🛰️ [REPORTER ERROR] Could not sync block alert: {e}")

    def background_sync_loop(self):
        """Periodically requests status state from live server API to synchronize stats and parameters"""
        last_sync_focus = False
        while self.running:
            try:
                data = self.fetch_json(API_STATUS_URL, method='GET')
                
                self.is_focus_active = data.get("isFocusActive", False)
                self.current_quest = data.get("currentQuestTitle", "No active track")
                self.user_health = data.get("userHealth", 3)
                self.user_xp = data.get("userXp", 100)
                self.work_mode = data.get("workMode", "survival")
                self.blocklist = data.get("blocklist", DEFAULT_BLOCKLIST)
                
                is_near = data.get("isDeadlineNear", False)
                urgent_title = data.get("urgentDeadlineTitle", "")
                self.update_urgent_deadline_banner(is_near, urgent_title)
                
                # Log state update
                quest_label = self.current_quest if len(self.current_quest) < 22 else self.current_quest[:20] + "..."
                print(f"🛰️ [SYNC] Focus: {self.is_focus_active} | Steve HP: {self.user_health}/3 | Mode: {self.work_mode}")
                
                # Update Overlay HUD text safely in Tkinter environment
                hearts = "❤️" * max(0, min(3, self.user_health))
                if self.user_health <= 0:
                    hearts = "💀 Wasted / Phantoms got you!"
                
                self.lbl_quest.config(text=f"Quest:\n{self.current_quest}")
                self.lbl_health.config(
                    text=f"{hearts} HP", 
                    fg="#EF4444" if self.user_health > 1 else "#F43F5E"
                )
                
                # Apply full screen and hardcore overlay transformations
                self.apply_mode_transitions()
                
                # Highlight if focus is initiated
                if self.is_focus_active:
                    if last_sync_focus != self.is_focus_active:
                        self.desktop_notification(
                            "🚨 FOCUS MODE ENGAGED!",
                            f"Monitoring processes! Restricted apps will be closed."
                        )
                    self.scan_and_terminate_blocked_processes()
                
                last_sync_focus = self.is_focus_active
            except Exception as e:
                print(f"🛰️ [SYNC ERROR] Connection lost to {API_STATUS_URL}: {e}")
                self.lbl_quest.config(text="Off-grid / Linking fail...")
                self.lbl_title.config(text="🛰️ LINK BREAK", fg="#94A3B8")
                
            time.sleep(3.5) # Poll with minimal footprint

    def cli_loop(self):
        """CLI Terminal support for minor tasks and app blockers configuration"""
        time.sleep(2) # Wait for startup to output clean menu
        print("\n\t--------------------------------------------------")
        print("\t⚔️  QUESTMASTER TERMINAL AGENT COMMAND CENTER")
        print("\t--------------------------------------------------")
        print("\tType 'help' to see available minor tasks & controls.")
        print("\t--------------------------------------------------\n")
        
        while self.running:
            try:
                sys.stdout.write("Questmaster CLI> ")
                sys.stdout.flush()
                line = sys.stdin.readline()
                if not line:
                    break
                
                parts = line.strip().split(maxsplit=1)
                if not parts:
                    continue
                
                cmd = parts[0].lower()
                args = parts[1] if len(parts) > 1 else ""
                
                if cmd == "help":
                    print("\n\t📜 AVAILABLE MINOR QUEST COMMANDS:")
                    print("\t--------------------------------------------------------")
                    print("\tlist                    - Show all active quests from cloud")
                    print("\tadd <quest_title>       - Mine/create a new minor task instantly")
                    print("\tcomplete <task_id>      - Register quest block as completed")
                    print("\tblocklist               - Inspect active app blocker list")
                    print("\tblockadd <app_name>     - Add app to local & cloud distraction list")
                    print("\tblockremove <app_name>  - Lift block shield for custom apps")
                    print("\tbypass                  - Trigger emergency break bypass override")
                    print("\tstatus                  - Refresh Steve status levels and HP")
                    print("\thelp                    - Show this scrolling instructions list")
                    print("\t--------------------------------------------------------\n")
                    
                elif cmd == "list":
                    try:
                        data = self.fetch_json(API_STATUS_URL, method="GET")
                        tasks = data.get("activeTasks", [])
                        print("\n\t🏰 CURRENT ACTIVE QUEST INVENTORY:")
                        print("\t--------------------------------------------------------")
                        if not tasks:
                            print("\t  No quests found in chest. Add some on web or via 'add'")
                        for idx, t in enumerate(tasks):
                            status = "🟢 DONE" if t.get("completed") else "🔴 MINING"
                            print(f"\t  [{idx+1}] ID: {t.get('id')} | '{t.get('title')}' ({status})")
                        print("\t--------------------------------------------------------\n")
                    except Exception as e:
                        print(f"❌ Error listing quests: {e}\n")
                        
                elif cmd == "add":
                    if not args:
                        print("❌ Title is required! Usage: add <quest_title>\n")
                        continue
                    try:
                        url = f"{APP_URL}/api/agent/minor-task/create"
                        res = self.fetch_json(url, method="POST", payload={"title": args})
                        task = res.get("task", {})
                        print(f"⛏️  New minor quest successfully forged: '{task.get('title')}' (ID: {task.get('id')})\n")
                    except Exception as e:
                        print(f"❌ Failed to forge task: {e}\n")
                        
                elif cmd == "complete":
                    if not args:
                        print("❌ Quest ID is required! Usage: complete <task_id>\n")
                        continue
                    try:
                        url = f"{APP_URL}/api/agent/minor-task/complete"
                        self.fetch_json(url, method="POST", payload={"taskId": args})
                        print(f"🛡️  Quest completed signal dispatched: '{args}'!\n")
                    except Exception as e:
                        print(f"❌ Failed to dispatch completed quest: {e}\n")
                        
                elif cmd == "blocklist":
                    print(f"\n\t🛑 ACTIVE BLOCKLISTED APPLICATIONS: {self.blocklist}\n")
                    
                elif cmd == "blockadd":
                    if not args:
                        print("❌ App name is required! Usage: blockadd <app_name>\n")
                        continue
                    try:
                        url = f"{APP_URL}/api/agent/blocklist/add"
                        res = self.fetch_json(url, method="POST", payload={"appName": args})
                        self.blocklist = res.get("blocklist", self.blocklist)
                        print(f"🛑 App '{args.lower()}' is added to the blocklist. Shield secured!\n")
                    except Exception as e:
                        print(f"❌ Failed to add block: {e}\n")
                        
                elif cmd == "blockremove":
                    if not args:
                        print("❌ App name is required! Usage: blockremove <app_name>\n")
                        continue
                    try:
                        url = f"{APP_URL}/api/agent/blocklist/remove"
                        res = self.fetch_json(url, method="POST", payload={"appName": args})
                        self.blocklist = res.get("blocklist", self.blocklist)
                        print(f"🟢 App '{args.lower()}' removed from blocklist. Shield lifted!\n")
                    except Exception as e:
                        print(f"❌ Failed to remove block: {e}\n")
                        
                elif cmd == "bypass":
                    self.trigger_emergency_bypass()
                    
                elif cmd == "status":
                    print(f"\n\tSTEVE HP: {self.user_health}/3 | XP: {self.user_xp} | Mode: {self.work_mode} | Focus active: {self.is_focus_active}\n")
                else:
                    print(f"❌ Command '{cmd}' unknown. Type 'help' for support.\n")
                    
            except Exception as e:
                print(f"❌ CLI Error: {e}")

    def run(self):
        """Starts the Tkinter loop"""
        try:
            self.root.mainloop()
        finally:
            self.running = False

if __name__ == "__main__":
    agent = QuestmasterLocalAgent()
    agent.run()
