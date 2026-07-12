import os
import time
import subprocess
import requests
import runpod

# Start the Node.js Express backend in the background (inheriting stdout/stderr so logs appear in RunPod console)
print("[RunPod Handler] Starting Node.js backend server...")
backend_process = subprocess.Popen(
    ["node", "server/index.js"]
)

# Wait for the backend to become healthy (listening on port 3001)
HEALTH_URL = "http://localhost:3001/api/health"
max_retries = 30
retries = 0
server_ready = False

while retries < max_retries:
    try:
        response = requests.get(HEALTH_URL, timeout=2)
        if response.status_code == 200:
            print("[RunPod Handler] Node.js backend server is healthy and ready!")
            server_ready = True
            break
    except requests.exceptions.RequestException:
        pass
    
    retries += 1
    print(f"[RunPod Handler] Waiting for Node.js server... ({retries}/{max_retries})")
    time.sleep(1)

if not server_ready:
    print("[RunPod Handler Error] Node.js backend failed to become healthy within the timeout.")
    raise RuntimeError("Node.js server failed to start.")

def handler(job):
    """
    RunPod serverless handler that forwards requests to the local Express backend.
    """
    job_input = job.get("input", {})
    
    # 1. Parse path and method (default to /api/generate POST if not specified)
    path = job_input.get("path", "/api/generate")
    method = job_input.get("method", "POST").upper()
    body = job_input.get("body", {})
    
    # 2. Fallback check for direct inputs
    # If no path is specified but prompt is provided, treat it as /api/generate
    if "prompt" in job_input and "path" not in job_input:
        path = "/api/generate"
        body = {
            "prompt": job_input.get("prompt"),
            "width": job_input.get("width", 512),
            "height": job_input.get("height", 512)
        }
    
    # If no path is specified but image is provided, treat it as /api/vectorize
    if "image" in job_input and "path" not in job_input:
        path = "/api/vectorize"
        body = {
            "image": job_input.get("image")
        }

    print(f"[RunPod Handler] Forwarding request to {method} http://localhost:3001{path}...")
    
    try:
        if method == "GET":
            res = requests.get(f"http://localhost:3001{path}", params=body, timeout=300)
        else:
            res = requests.post(f"http://localhost:3001{path}", json=body, timeout=300)
            
        is_json = res.headers.get("content-type", "").startswith("application/json")
        return {
            "statusCode": res.status_code,
            "body": res.json() if is_json else res.text
        }
    except Exception as e:
        print(f"[RunPod Handler Error] Request forwarding failed: {str(e)}")
        return {
            "statusCode": 500,
            "error": f"Failed to forward request: {str(e)}"
        }

# Start the RunPod serverless worker
print("[RunPod Handler] Starting RunPod serverless worker loop...")
runpod.serverless.start({"handler": handler})
