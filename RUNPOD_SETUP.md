# RunPod GPU + Macbook M3 Setup Guide

This guide explains how to connect the **buatlogoo** backend running on your Macbook M3 to your GPU instance on RunPod running Stable Diffusion.

---

## Choose Your RunPod Architecture

RunPod offers two types of GPU resources. Select the one that matches your workflow:

### Option A: RunPod Pod (Easiest for UI & Direct Testing)
This runs a persistent GPU instance hosting a Stable Diffusion WebUI (Automatic1111).

1. **Deploy a Pod**:
   - Go to your RunPod Dashboard and click **Deploy**.
   - Select a GPU (e.g., **RTX 4090** or **RTX 3090** is excellent for this).
   - Under templates, choose **RunPod Stable Diffusion** (or search for `runpod/stable-diffusion-webui`).
   - Click **Customize Deployment** and ensure that the command starts with `--api` enabled (most RunPod SD templates have this active by default on port `3000` or `7860`).
   
2. **Get Your URL**:
   - Once the Pod transitions to `RUNNING`, click **Connect**.
   - Copy the HTTP connection port link for port **3000** (or 7860 depending on your template). It will look like this:
     `https://xxxxxx-3000.proxy.runpod.net/`
     
3. **Configure `.env`**:
   - Open your [.env](file:///Users/diogilbran/buatlogoo/.env) file at the root of the project.
   - Paste the URL into `RUNPOD_POD_URL`:
     ```ini
     RUNPOD_POD_URL=https://xxxxxx-3000.proxy.runpod.net
     ```
   - Keep the other variables blank.

---

### Option B: RunPod Serverless (Best for Production & Auto-scaling)
This runs on-demand GPUs that spin up only when generating a logo, scaling down to $0 when idle.

1. **Deploy Serverless Endpoint**:
   - Go to RunPod Dashboard -> **Serverless** -> **Endpoints**.
   - Click **New Endpoint**.
   - Select a template for Stable Diffusion (e.g., `runpod/serverless-stable-diffusion`).
   - Create the endpoint and copy the **Endpoint ID** (e.g., `abc123xyz`).

2. **Generate API Key**:
   - Go to RunPod Dashboard -> **Settings** -> **API Keys**.
   - Generate a new API Key and copy it.

3. **Configure `.env`**:
   - Open your [.env](file:///Users/diogilbran/buatlogoo/.env) file.
   - Leave `RUNPOD_POD_URL` blank.
   - Fill in:
     ```ini
     RUNPOD_API_KEY=your_copied_api_key
     RUNPOD_ENDPOINT_ID=abc123xyz
     ```

---

## Running the Servers on Your Macbook M3

We have set up the project so you can run the backend and frontend simultaneously.

1. **Navigate to the workspace**:
   Open your terminal in `/Users/diogilbran/buatlogoo`.

2. **Start the Backend server**:
   ```bash
   cd server
   node index.js
   ```
   *(Running on port `3001`)*

3. **Start the Frontend client**:
   In another terminal tab/window:
   ```bash
   npm run dev
   ```
   *(Running on port `5173`)*

4. **Verify connection**:
   Open **[http://localhost:3001/api/health](http://localhost:3001/api/health)** in your browser. It will display a JSON status confirming which keys are successfully loaded from your `.env` file.
