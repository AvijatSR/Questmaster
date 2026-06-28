#!/usr/bin/env python3
"""
 QUESTMASTER END-TO-END VERIFICATION TEST SUITE
This script tests the Express server APIs, the agent synchronization mechanics,
and validates both the web-app endpoints and the python companion logic.
"""
#note: uncomment for testing


'''
import sys
import json
import urllib.request
import urllib.parse
import urllib.error
import ssl

HOST = "http://localhost:3000"

def fetch_json(path, method='GET', payload=None):
    url = f"{HOST}{path}"
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    
    headers = {
        'User-Agent': 'Questmaster-Test-Suite',
        'Accept': 'application/json'
    }
    
    data_bytes = None
    if payload is not None:
        data_bytes = json.dumps(payload).encode('utf-8')
        headers['Content-Type'] = 'application/json'
        
    req = urllib.request.Request(url, data=data_bytes, headers=headers, method=method)
    
    with urllib.request.urlopen(req, timeout=5, context=ctx) as response:
        return json.loads(response.read().decode('utf-8'))

def run_tests():
    
    
    success_count = 0
    fail_count = 0
    results = []

    # Test 1: Fetch Agent Status
    try:
        print(" TEST 1: Probing `/api/agent/status` (GET)...")
        status = fetch_json("/api/agent/status")
        assert "userHealth" in status, "Missing userHealth key"
        assert "blocklist" in status, "Missing blocklist key"
        assert "isFocusActive" in status, "Missing isFocusActive key"
        print("TEST 1 PASSED: Web app API is alive and responsive!")
        results.append(("Status Probe", "SUCCESS", "Returned current state accurately."))
        success_count += 1
    except Exception as e:
        print(f" TEST 1 FAILED: {e}")
        results.append(("Status Probe", "FAILED", str(e)))
        fail_count += 1

    # Test 2: Update Agent State
    try:
        print("\n TEST 2: Updating Agent State `/api/agent/update` (POST)...")
        update_payload = {
            "isFocusActive": True,
            "currentQuestTitle": "Defeat the Dragon of Homework",
            "userHealth": 3,
            "workMode": "hardcore"
        }
        res = fetch_json("/api/agent/update", method="POST", payload=update_payload)
        assert res.get("success") is True, "Success should be true"
        assert res["state"]["isFocusActive"] is True, "State didn't update isFocusActive"
        assert res["state"]["currentQuestTitle"] == "Defeat the Dragon of Homework", "Quest title did not update"
        assert res["state"]["workMode"] == "hardcore", "Work mode did not update to hardcore"
        print(" TEST 2 PASSED: Agent state updates successfully processed!")
        results.append(("State Update", "SUCCESS", "Updated focus state, active quest, and mode to hardcore."))
        success_count += 1
    except Exception as e:
        print(f" TEST 2 FAILED: {e}")
        results.append(("State Update", "FAILED", str(e)))
        fail_count += 1

    # Test 3: Report Distraction App Intercept
    try:
        print("\n TEST 3: Simulating Application Block Interception `/api/agent/report-block` (POST)...")
        block_payload = {"appName": "Discord"}
        res = fetch_json("/api/agent/report-block", method="POST", payload=block_payload)
        assert res.get("success") is True, "Success should be true"
        assert "alert" in res, "Missing alert details in report response"
        # Heart count should decrease by 1 due to infraction
        assert res["state"]["userHealth"] < 3, "User health should have decreased following infraction!"
        print(f" TEST 3 PASSED: Intercepted app logged! Hearts remaining: {res['state']['userHealth']}")
        results.append(("Distraction Blocking", "SUCCESS", f"Infraction processed, deducted Steve's health to {res['state']['userHealth']} HP."))
        success_count += 1
    except Exception as e:
        print(f" TEST 3 FAILED: {e}")
        results.append(("Distraction Blocking", "FAILED", str(e)))
        fail_count += 1

    # Test 4: Manage App Blocklist
    try:
        print("\nTEST 4: Modifying Blocklist `/api/agent/blocklist/add` & `/remove` (POST)...")
        add_res = fetch_json("/api/agent/blocklist/add", method="POST", payload={"appName": "mineplex"})
        assert "mineplex" in add_res["blocklist"], "mineplex was not added to blocklist"
        
        rem_res = fetch_json("/api/agent/blocklist/remove", method="POST", payload={"appName": "mineplex"})
        assert "mineplex" not in rem_res["blocklist"], "mineplex was not removed from blocklist"
        print("TEST 4 PASSED: Dynamic App Blocklist addition and removal")
        results.append(("Blocklist Management", "SUCCESS", "Added and removed distraction apps dynamically."))
        success_count += 1
    except Exception as e:
        print(f"TEST 4 FAILED: {e}")
        results.append(("Blocklist Management", "FAILED", str(e)))
        fail_count += 1

    # Test 5: Minor Task Commands
    try:
        print("\n TEST 5: Creating and completing minor tasks `/api/agent/minor-task/create` (POST)...")
        create_res = fetch_json("/api/agent/minor-task/create", method="POST", payload={"title": "Smelt 10 gold bars"})
        assert create_res.get("success") is True, "Failed to create minor task"
        task_id = create_res["task"]["id"]
        
        complete_res = fetch_json("/api/agent/minor-task/complete", method="POST", payload={"taskId": task_id})
        assert complete_res.get("success") is True, "Failed to complete minor task"
        print("TEST 5 PASSED: Local companion CLI command routing is fully operational!")
        results.append(("CLI Command Routing", "SUCCESS", "Successfully routed task creation/completion from local agent CLI."))
        success_count += 1
    except Exception as e:
        print(f" TEST 5 FAILED: {e}")
        results.append(("CLI Command Routing", "FAILED", str(e)))
        fail_count += 1

    # Test 6: AI microsteps
    try:
        print("\n TEST 6: Requesting AI Quest Decomposition `/api/ai/divide-task` (POST)...")
        ai_payload = {
            "title": "Build Obsidian Portal",
            "description": "Acquire diamond pickaxe and mine 10 blocks",
            "category": "deadline"
        }
        res = fetch_json("/api/ai/divide-task", method="POST", payload=ai_payload)
        assert "microsteps" in res, "AI did not return microsteps array"
        assert len(res["microsteps"]) > 0, "AI microsteps array is empty"
        print(f" TEST 6 PASSED: AI 'Quest Mining' returned {len(res['microsteps'])} action steps!")
        results.append(("AI Quest Mining", "SUCCESS", f"Generated {len(res['microsteps'])} structured sub-steps with advisory nudges."))
        success_count += 1
    except Exception as e:
        print(f" TEST 6 FAILED: {e}")
        results.append(("AI Quest Mining", "FAILED", str(e)))
        fail_count += 1

    # Test 7: Google Fit 
    try:
        print("\n TEST 7: Inspecting Google Fit Connection Status `/api/auth/google-fit/status` (GET)...")
        fit_status = fetch_json("/api/auth/google-fit/status")
        assert "connected" in fit_status, "Missing connection status key"
        assert "configured" in fit_status, "Missing configuration status key"
        print(" TEST 7 PASSED: Google Fit coupling endpoints verified!")
        results.append(("Google Fit Sync", "SUCCESS", "Verified sleep Coupling state indicators."))
        success_count += 1
    except Exception as e:
        print(f" TEST 7 FAILED: {e}")
        results.append(("Google Fit Sync", "FAILED", str(e)))
        fail_count += 1

    print("\n======================================================================")
    print(" QUESTMASTER SYSTEM TEST EXECUTION REPORT")
    print("======================================================================")
    print(f"TOTAL TESTS RUN: {success_count + fail_count}")
    print(f"SUCCESSFUL:      {success_count}")
    print(f"UNSUCCESSFUL:    {fail_count}\n")
    
    print(f"{'Test Feature':<25} | {'Status':<10} | {'Observations/Outputs'}")
    print("-" * 80)
    for title, status, obs in results:
        indicator = "SUCCESS" if status == "SUCCESS" else " FAILED"
        print(f"{title:<25} | {indicator:<10} | {obs}")
    

    if fail_count > 0:
        sys.exit(1)
    else:
        sys.exit(0)

if __name__ == "__main__":
    run_tests()
'''