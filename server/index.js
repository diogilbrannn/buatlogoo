import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { Jimp } = require('jimp');
const potrace = require('potrace');
// runpod.serverless.start()

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.join(__dirname, "../.env"),
});

// Helper function to convert ComfyUI standard UI format to API format on-the-fly
function convertUiToApi(uiWorkflow) {
  if (!uiWorkflow.nodes || !Array.isArray(uiWorkflow.nodes)) {
    return uiWorkflow; // Already in API format
  }

  const apiWorkflow = {};
  
  // 1. Loop through all nodes and create their basic entries
  uiWorkflow.nodes.forEach(node => {
    const apiNode = {
      inputs: {},
      class_type: node.type,
      _meta: { title: node.title || node.type }
    };
    
    // Map widgets_values to inputs based on node type
    if (node.widgets_values && Array.isArray(node.widgets_values)) {
      const vals = node.widgets_values;
      if (node.type === 'CheckpointLoaderSimple') {
        apiNode.inputs.ckpt_name = vals[0];
      } else if (node.type === 'LoraLoader') {
        apiNode.inputs.lora_name = vals[0];
        apiNode.inputs.strength_model = typeof vals[1] === 'number' ? vals[1] : 1.0;
        apiNode.inputs.strength_clip = typeof vals[2] === 'number' ? vals[2] : 1.0;
      } else if (node.type === 'CLIPTextEncode') {
        apiNode.inputs.text = vals[0];
      } else if (node.type === 'EmptyLatentImage') {
        apiNode.inputs.width = typeof vals[0] === 'number' ? vals[0] : 512;
        apiNode.inputs.height = typeof vals[1] === 'number' ? vals[1] : 512;
        apiNode.inputs.batch_size = typeof vals[2] === 'number' ? vals[2] : 1;
      } else if (node.type === 'KSampler') {
        apiNode.inputs.seed = typeof vals[0] === 'number' ? vals[0] : 0;
        // Skip control_after_generate which is vals[1]
        apiNode.inputs.steps = typeof vals[2] === 'number' ? vals[2] : 20;
        apiNode.inputs.cfg = typeof vals[3] === 'number' ? vals[3] : 7.0;
        apiNode.inputs.sampler_name = vals[4] || 'euler';
        apiNode.inputs.scheduler = vals[5] || 'normal';
        apiNode.inputs.denoise = typeof vals[6] === 'number' ? vals[6] : 1.0;
      } else if (node.type === 'SaveImage') {
        apiNode.inputs.filename_prefix = vals[0] || 'ComfyUI';
      }
    }
    
    apiWorkflow[node.id.toString()] = apiNode;
  });
  
  // 2. Loop through all links to connect input sockets
  // Link structure: [link_id, origin_node_id, origin_slot_index, dest_node_id, dest_slot_index, type]
  if (uiWorkflow.links && Array.isArray(uiWorkflow.links)) {
    uiWorkflow.links.forEach(link => {
      if (!link || link.length < 5) return;
      const [linkId, originId, originSlot, destId, destSlot, type] = link;
      
      const destNode = apiWorkflow[destId.toString()];
      if (!destNode) return;
      
      // Find the input name at destSlot index for this node type
      let inputName = '';
      const nodeType = destNode.class_type;
      
      if (nodeType === 'LoraLoader') {
        inputName = destSlot === 0 ? 'model' : 'clip';
      } else if (nodeType === 'CLIPTextEncode') {
        inputName = 'clip';
      } else if (nodeType === 'KSampler') {
        if (destSlot === 0) inputName = 'model';
        else if (destSlot === 1) inputName = 'positive';
        else if (destSlot === 2) inputName = 'negative';
        else if (destSlot === 3) inputName = 'latent_image';
      } else if (nodeType === 'VAEDecode') {
        inputName = destSlot === 0 ? 'samples' : 'vae';
      } else if (nodeType === 'SaveImage') {
        inputName = 'images';
      }
      
      if (inputName) {
        destNode.inputs[inputName] = [originId.toString(), originSlot];
      }
    });
  }
  
  return apiWorkflow;
}

function extractServerlessImage(jobOutput) {
  if (!jobOutput) return '';

  // Format umum worker-comfyui
  if (Array.isArray(jobOutput.images) && jobOutput.images.length > 0) {
    const first = jobOutput.images[0];

    if (typeof first === 'string') {
      return first;
    }

    return (
      first.image ||
      first.data ||
      first.base64 ||
      first.url ||
      ''
    );
  }

  // Beberapa worker membungkus output dalam message
  if (
    jobOutput.message &&
    Array.isArray(jobOutput.message.images) &&
    jobOutput.message.images.length > 0
  ) {
    const first = jobOutput.message.images[0];
    return typeof first === 'string'
      ? first
      : first.image || first.data || first.base64 || first.url || '';
  }

  if (typeof jobOutput.image === 'string') {
    return jobOutput.image;
  }

  return '';
}

console.log("================================");
console.log("ENV TEST");
console.log("RUNPOD_POD_URL =", process.env.RUNPOD_POD_URL);
console.log("================================");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Health check endpoint (Updated to only report RUNPOD_POD_URL setup status)
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'buatlogoo ComfyUI backend is running successfully.',
    config: {
      hasPodUrl: !!process.env.RUNPOD_POD_URL,
      podUrl: process.env.RUNPOD_POD_URL || null
    }
  });
});

// ComfyUI Logo generation endpoint
app.post('/api/generate', async (req, res) => {
  const { prompt, width = 512, height = 512 } = req.body;

  if (!prompt) {
    return res.status(400).json({ error: 'Prompt is required' });
  }

  // Ensure width and height are integers (SD 1.5 defaults to 512x512 to prevent tiling patterns)
  const finalWidth = parseInt(width, 10) || 512;
  const finalHeight = parseInt(height, 10) || 512;

  console.log(`\n========================================`);
  console.log(`[Generate] Initiating ComfyUI task...`);
  console.log(`Prompt: "${prompt}"`);
  console.log(`Size:   ${finalWidth}x${finalHeight}`);
  console.log(`========================================`);

  // Verify GPU backend configuration
  let podUrl = process.env.RUNPOD_POD_URL ? process.env.RUNPOD_POD_URL.trim() : '';
  const apiKey = process.env.RUNPOD_API_KEY ? process.env.RUNPOD_API_KEY.trim() : '';
  const endpointId = process.env.RUNPOD_ENDPOINT_ID ? process.env.RUNPOD_ENDPOINT_ID.trim() : '';
  const isServerlessGpu = !!(apiKey && endpointId);

  if (!podUrl && !isServerlessGpu) {
    console.error('[Generate Error] No GPU backend configured in environment variables.');
    return res.status(500).json({ error: 'Konfigurasi GPU (RUNPOD_POD_URL atau RUNPOD_API_KEY + RUNPOD_ENDPOINT_ID) belum diset.' });
  }

  // Normalize URL by removing trailing slash
  if (podUrl && podUrl.endsWith('/')) {
    podUrl = podUrl.slice(0, -1);
  }

  try {
    // 3. Load workflow_sd15_lora_logo.json from disk
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    const workflowPath = path.join(__dirname, 'workflow_sd15_lora_logo.json');

    console.log(`[Generate] Reading workflow from: ${workflowPath}`);
    const rawWorkflowText = await fs.promises.readFile(workflowPath, 'utf8');
    const parsedWorkflow = JSON.parse(rawWorkflowText);
    
    // Check if the loaded workflow is in standard UI format and convert it on-the-fly
    const workflow = convertUiToApi(parsedWorkflow);

    // 4. Find node IDs dynamically by class_type to prevent breaking on layout changes
    const getNodesByType = (type) => {
      return Object.keys(workflow).filter(id => workflow[id].class_type === type);
    };

    const samplerIds = getNodesByType('KSampler');
    if (samplerIds.length === 0) {
      throw new Error('ComfyUI workflow structure error: KSampler node is missing.');
    }
    const samplerId = samplerIds[0];

    // Auto-detect Positive and Negative CLIP text nodes by looking at KSampler input connections
    let positiveNodeId = "3";
    let negativeNodeId = "4";
    if (workflow[samplerId].inputs) {
      if (workflow[samplerId].inputs.positive) {
        positiveNodeId = workflow[samplerId].inputs.positive[0];
      }
      if (workflow[samplerId].inputs.negative) {
        negativeNodeId = workflow[samplerId].inputs.negative[0];
      }
    }

    // Auto-detect EmptyLatentImage node
    let latentImageId = "5";
    if (workflow[samplerId].inputs && workflow[samplerId].inputs.latent_image) {
      latentImageId = workflow[samplerId].inputs.latent_image[0];
    }

    // Auto-detect LoraLoader node
    const loraLoaderIds = getNodesByType('LoraLoader');
    const loraLoaderId = loraLoaderIds.length > 0 ? loraLoaderIds[0] : null;

    // Auto-detect CheckpointLoader node
    const ckptLoaderIds = getNodesByType('CheckpointLoaderSimple');
    const ckptLoaderId = ckptLoaderIds.length > 0 ? ckptLoaderIds[0] : null;

    // Auto-detect SaveImage node
    const saveImageIds = getNodesByType('SaveImage');
    const saveImageId = saveImageIds.length > 0 ? saveImageIds[0] : "8";

    // - Dynamically query ComfyUI /object_info to resolve correct Checkpoint name and LoRA path on this specific pod
    const currentWfLora = loraLoaderId && workflow[loraLoaderId] && workflow[loraLoaderId].inputs && workflow[loraLoaderId].inputs.lora_name;
    let activeLoraName = currentWfLora || "logominimalisku.safetensors";
    let activeCheckpointName = "v1-5-pruned-emaonly.safetensors";

    if (!isServerlessGpu) {
      try {
        const objectInfoResponse = await axios.get(`${podUrl}/object_info`, { timeout: 3000 });
        
        // Resolve LoRA path
        const loraLoaderNode = objectInfoResponse.data.LoraLoader || objectInfoResponse.data.LoraLoaderSimple;
        if (loraLoaderNode && loraLoaderNode.input && loraLoaderNode.input.required && loraLoaderNode.input.required.lora_name) {
          const availableLoras = loraLoaderNode.input.required.lora_name[0];
          const targetFilename = activeLoraName.split('/').pop();
          const match = availableLoras.find(name => name.endsWith(targetFilename));
          if (match) {
            activeLoraName = match;
            console.log(`[Generate] Dynamically resolved LoRA name: '${activeLoraName}'`);
          }
        }

        // Resolve Checkpoint name
        const ckptLoaderNode = objectInfoResponse.data.CheckpointLoaderSimple || objectInfoResponse.data.CheckpointLoader;
        if (ckptLoaderNode && ckptLoaderNode.input && ckptLoaderNode.input.required && ckptLoaderNode.input.required.ckpt_name) {
          const availableCheckpoints = ckptLoaderNode.input.required.ckpt_name[0];
          const currentWfCheckpoint = ckptLoaderId && workflow[ckptLoaderId] && workflow[ckptLoaderId].inputs && workflow[ckptLoaderId].inputs.ckpt_name;
          if (currentWfCheckpoint) {
            const targetCkpt = currentWfCheckpoint.split('/').pop();
            const match = availableCheckpoints.find(name => name.endsWith(targetCkpt));
            if (match) {
              activeCheckpointName = match;
            } else if (availableCheckpoints.includes(currentWfCheckpoint)) {
              activeCheckpointName = currentWfCheckpoint;
            } else if (availableCheckpoints.length > 0) {
              activeCheckpointName = availableCheckpoints[0];
            }
          } else if (availableCheckpoints.length > 0) {
            activeCheckpointName = availableCheckpoints[0];
          }
          console.log(`[Generate] Dynamically resolved Checkpoint name: '${activeCheckpointName}'`);
        }
      } catch (infoErr) {
        console.warn(`[Generate Warning] Failed to query object_info for dynamic resolver: ${infoErr.message}`);
      }
    }

    // Apply Overrides:
    // - Replace Positive prompt text
    if (workflow[positiveNodeId] && workflow[positiveNodeId].inputs) {
      workflow[positiveNodeId].inputs.text = prompt;
      console.log(`[Generate] Updated Positive Prompt Node "${positiveNodeId}" with user prompt.`);
    }

    // - Replace dimensions
    if (workflow[latentImageId] && workflow[latentImageId].inputs) {
      workflow[latentImageId].inputs.width = finalWidth;
      workflow[latentImageId].inputs.height = finalHeight;
      console.log(`[Generate] Updated EmptyLatentImage Node "${latentImageId}" dimensions: ${finalWidth}x${finalHeight}`);
    }

    // - Replace Negative prompt text
    if (workflow[negativeNodeId] && workflow[negativeNodeId].inputs) {
      workflow[negativeNodeId].inputs.text = "photorealistic, 3d, render, gradient, shadow, text, watermark, (border:1.4), (frame:1.4), (container:1.4), (box:1.4), (circle:1.4), (app icon:1.4), (square:1.4), (rounded rectangle:1.4), (outline border:1.4), (cross:1.4), (plus sign:1.4), (plus symbol:1.4), (grunge:1.4), (distressed:1.4), (dirty:1.4), (brush stroke:1.4), (paint drips:1.4), (stamp:1.4), (paper texture:1.4), (texture:1.4), (noise:1.4), (sketch:1.4), mockup, wood, wooden, dark background, colored background, non-white background, detailed illustration, color, colorful, 3d shading, depth, 3d volume, emboss";
      console.log(`[Generate] Updated Negative Prompt Node "${negativeNodeId}" with negative exclusions.`);
    }

    // - Replace CheckpointLoader inputs
    if (ckptLoaderId && workflow[ckptLoaderId] && workflow[ckptLoaderId].inputs) {
      workflow[ckptLoaderId].inputs.ckpt_name = activeCheckpointName;
      console.log(`[Generate] Set CheckpointLoader Node "${ckptLoaderId}" to '${activeCheckpointName}'.`);
    }

    // - Replace LoraLoader inputs
    if (loraLoaderId && workflow[loraLoaderId] && workflow[loraLoaderId].inputs) {
      workflow[loraLoaderId].inputs.lora_name = activeLoraName;
      const currentWfStrengthModel = workflow[loraLoaderId].inputs.strength_model;
      const currentWfStrengthClip = workflow[loraLoaderId].inputs.strength_clip;
      workflow[loraLoaderId].inputs.strength_model = currentWfStrengthModel !== undefined ? currentWfStrengthModel : 0.85;
      workflow[loraLoaderId].inputs.strength_clip = currentWfStrengthClip !== undefined ? currentWfStrengthClip : 0.85;
      console.log(`[Generate] Set LoraLoader Node "${loraLoaderId}" to '${activeLoraName}' with strength model: ${workflow[loraLoaderId].inputs.strength_model}, clip: ${workflow[loraLoaderId].inputs.strength_clip}.`);
    }

    // - Randomize KSampler seed
    if (workflow[samplerId] && workflow[samplerId].inputs) {
      const randomSeed = Math.floor(Math.random() * 1000000000000000);
      workflow[samplerId].inputs.seed = randomSeed;
      console.log(`[Generate] Randomized KSampler Node "${samplerId}" seed: ${randomSeed}`);
    }

    let imageBuffer;

    if (isServerlessGpu) {
      console.log(`[Generate] Initiating serverless GPU generation on RunPod endpoint: ${endpointId}...`);
      const runRes = await axios.post(`https://api.runpod.ai/v2/${endpointId}/run`, {
        input: {
          workflow
        }
      }, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 20000
      });

      const jobId = runRes.data.id;
      let status = runRes.data.status;
      console.log(`[Generate] Serverless Job Queued. Job ID: ${jobId}. Status: ${status}`);

      let pollAttempt = 0;
      const maxPolls = 150; // 300 seconds maximum polling time
      let jobOutput = null;

      while (pollAttempt < maxPolls) {
        if (status === 'COMPLETED') {
          jobOutput = runRes.data.output;
          break;
        } else if (status === 'FAILED' || status === 'CANCELLED') {
          throw new Error(`RunPod serverless job failed with status: ${status}`);
        }

        await new Promise(r => setTimeout(r, 2000));
        pollAttempt++;

        const checkRes = await axios.get(`https://api.runpod.ai/v2/${endpointId}/status/${jobId}`, {
          headers: { 'Authorization': `Bearer ${apiKey}` },
          timeout: 5000
        });
        status = checkRes.data.status;
        console.log(`[Generate] Polling job ${jobId} status: ${status} (attempt ${pollAttempt}/${maxPolls})`);

        if (status === 'COMPLETED') {
          jobOutput = checkRes.data.output;
          break;
        }
      }

      if (!jobOutput) {
        throw new Error("Timeout waiting for serverless GPU generation to complete.");
      }

      const base64OrUrl = extractServerlessImage(jobOutput);

      if (!base64OrUrl) {
        console.error(
          '[Generate Error] Unknown serverless output format:',
          JSON.stringify(jobOutput, null, 2)
        );

        throw new Error(
          'RunPod selesai, tetapi gambar tidak ditemukan dalam output worker.'
        );
      }

      if (base64OrUrl.startsWith('http')) {
        console.log(`[Generate] Downloading image from serverless URL: ${base64OrUrl}`);
        const downloadRes = await axios.get(base64OrUrl, { responseType: 'arraybuffer' });
        imageBuffer = Buffer.from(downloadRes.data);
      } else {
        console.log(`[Generate] Decoding base64 image from serverless output...`);
        const cleanBase64 = base64OrUrl.replace(/^data:image\/\w+;base64,/, "");
        imageBuffer = Buffer.from(cleanBase64, 'base64');
      }
    } else {
      // 5. Send workflow to POST {RUNPOD_POD_URL}/prompt
      const promptUrl = `${podUrl}/prompt`;
      console.log(`[Generate] Sending workflow to ComfyUI endpoint: ${promptUrl}`);

      const promptResponse = await axios.post(promptUrl, {
        prompt: workflow
      }, {
        headers: { 'Content-Type': 'application/json' },
        timeout: 10000 // 10s queue request timeout
      });

      // 6. Receive prompt_id
      const { prompt_id } = promptResponse.data;
      if (!prompt_id) {
        console.error('[Generate Error] ComfyUI queue response:', promptResponse.data);
        throw new Error('ComfyUI server did not return a prompt_id in response.');
      }
      console.log(`[Generate] Workflow queued successfully. Prompt ID: ${prompt_id}`);

      // 7. Poll GET {RUNPOD_POD_URL}/history/{prompt_id} until generation is complete
      const historyUrl = `${podUrl}/history/${prompt_id}`;
      const maxPollAttempts = 300; // 300s maximum polling time
      let attempt = 0;
      let historyData = null;

      console.log(`[Generate] Starting status polling for task ${prompt_id}...`);

      while (attempt < maxPollAttempts) {
        attempt++;

        try {
          const historyResponse = await axios.get(historyUrl, { timeout: 4000 });

          // ComfyUI returns history keyed by the prompt_id when the run finishes.
          if (historyResponse.data && historyResponse.data[prompt_id]) {
            historyData = historyResponse.data[prompt_id];
            console.log(`[Generate] Task execution finished after ${attempt} seconds!`);
            break;
          }
        } catch (pollErr) {
          console.warn(`[Generate Warning] Polling failed on attempt ${attempt}: ${pollErr.message}`);
        }

        // Delay 1 second before next poll attempt
        await new Promise(resolve => setTimeout(resolve, 1000));
      }

      if (!historyData) {
        throw new Error(`Execution timed out. ComfyUI did not complete the prompt within ${maxPollAttempts} seconds.`);
      }

      // 8. Read the generated image information from the dynamically detected Save Image node
      if (historyData.status && historyData.status.status_str === "error") {
        const errorMsgObj = historyData.status.messages && historyData.status.messages.find(msg => msg[0] === "execution_error");
        if (errorMsgObj && errorMsgObj[1]) {
          const details = errorMsgObj[1];
          console.error('[Generate Error] ComfyUI execution error:', details);
          throw new Error(`ComfyUI Node "${details.node_id}" (${details.node_type}) failed: ${details.exception_message.trim()}`);
        }
      }

      const outputs = historyData.outputs;
      if (!outputs || !outputs[saveImageId] || !outputs[saveImageId].images || outputs[saveImageId].images.length === 0) {
        console.error('[Generate Error] History output structure:', outputs);
        throw new Error(`ComfyUI outputs do not contain image metadata under SaveImage node "${saveImageId}".`);
      }

      const { filename, subfolder, type } = outputs[saveImageId].images[0];
      console.log(`[Generate] Target image metadata: filename="${filename}", subfolder="${subfolder}", type="${type}"`);

      // 9. Download the generated image using GET {RUNPOD_POD_URL}/view
      const viewUrl = `${podUrl}/view`;
      console.log(`[Generate] Downloading binary from ComfyUI view API: ${viewUrl}`);

      const viewResponse = await axios.get(viewUrl, {
        params: {
          filename,
          subfolder,
          type
        },
        responseType: 'arraybuffer',
        timeout: 15000 // 15s image download timeout
      });

      imageBuffer = Buffer.from(viewResponse.data);
    }

    // 10. Process image buffer to make background transparent using Jimp
    console.log(`[Generate] Processing image to remove white background...`);
    const image = await Jimp.read(imageBuffer);
    
    const width = image.bitmap.width;
    const height = image.bitmap.height;
    const data = image.bitmap.data;
    
    // Check if the image has a dark/black background (inverted colors)
    // We sample 8 points slightly inset (15 pixels) from the border to handle rounded corners
    const inset = 15;
    const samplePoints = [
      [inset, inset],                         // top-left
      [width / 2, inset],                     // top-center
      [width - 1 - inset, inset],             // top-right
      [inset, height / 2],                    // middle-left
      [width - 1 - inset, height / 2],        // middle-right
      [inset, height - 1 - inset],            // bottom-left
      [width / 2, height - 1 - inset],        // bottom-center
      [width - 1 - inset, height - 1 - inset] // bottom-right
    ];
    let darkSampleCount = 0;
    for (const [sx, sy] of samplePoints) {
      const px = Math.floor(sx);
      const py = Math.floor(sy);
      const idx = (py * width + px) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      if (gray < 130) {
        darkSampleCount++;
      }
    }
    
    if (darkSampleCount >= 5) {
      console.log(`[Generate] Inversion Detector: ${darkSampleCount}/8 dark edge samples. Inverting image colors...`);
      for (let i = 0; i < data.length; i += 4) {
        data[i] = 255 - data[i];       // Invert R
        data[i + 1] = 255 - data[i + 1]; // Invert G
        data[i + 2] = 255 - data[i + 2]; // Invert B
      }
    }
    
    const visited = new Uint8Array(width * height);
    
    // Check if pixel is white-ish or light gray to capture off-white backgrounds
    const isWhite = (x, y) => {
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      
      // Matches bright white/off-white background, light gray container, or soft outer shadows
      return (r > 185 && g > 185 && b > 185) || (max > 120 && (max - min) < 25);
    };
    
    const queue = [];
    const addPixel = (x, y) => {
      const key = y * width + x;
      if (!visited[key] && isWhite(x, y)) {
        visited[key] = 1;
        queue.push([x, y]);
      }
    };
    
    // Add border/corner pixels to initiate boundary flood fill
    for (let x = 0; x < width; x++) {
      addPixel(x, 0);
      addPixel(x, height - 1);
    }
    for (let y = 0; y < height; y++) {
      addPixel(0, y);
      addPixel(width - 1, y);
    }
    
    // BFS Flood Fill from edges inwards
    let head = 0;
    while (head < queue.length) {
      const [cx, cy] = queue[head++];
      const idx = (cy * width + cx) * 4;
      
      // Make background transparent
      data[idx + 3] = 0; // Alpha channel = 0
      
      // Check 4-connectivity neighbors
      if (cx > 0) addPixel(cx - 1, cy);
      if (cx < width - 1) addPixel(cx + 1, cy);
      if (cy > 0) addPixel(cx, cy - 1);
      if (cy < height - 1) addPixel(cx, cy + 1);
    }
    
    // Apply grayscale thresholding to non-transparent pixels to guarantee pure black & white flat vector
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        if (data[idx + 3] !== 0) { // Only process non-background pixels
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const gray = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
          
          if (gray < 200) {
            // Dark pixels become solid black
            data[idx] = 0;
            data[idx + 1] = 0;
            data[idx + 2] = 0;
          } else {
            // Bright/cream pixels become solid white
            data[idx] = 255;
            data[idx + 1] = 255;
            data[idx + 2] = 255;
          }
        }
      }
    }
    
    // Convert transparent image to PNG buffer
    const processedBuffer = await image.getBuffer('image/png');
    
    // 11. Convert the binary image buffer into Base64
    const base64Image = processedBuffer.toString('base64');
    const dataUri = `data:image/png;base64,${base64Image}`;
 
    console.log(`[Generate] Transparent PNG base64 payload ready. Size: ${Math.round(base64Image.length / 1024)} KB.`);
 
    // 12. Return Data URI
    return res.json({ image: dataUri });

  } catch (error) {
    console.error(`[Generate Error] ComfyUI integration failed:`, error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response body:', error.response.data);
      return res.status(error.response.status).json({
        error: `ComfyUI GPU server returned error: ${error.response.statusText}`,
        details: error.response.data
      });
    }
    return res.status(500).json({ error: error.message || 'Internal server error executing ComfyUI workflow.' });
  }
});

// Dynamic vectorization endpoint using potrace
app.post('/api/vectorize', async (req, res) => {
  const { image, color = '#000000' } = req.body;

  if (!image) {
    return res.status(400).json({ error: 'Image data is required' });
  }

  try {
    const base64Data = image.replace(/^data:image\/png;base64,/, "");
    const imageBuffer = Buffer.from(base64Data, 'base64');

    potrace.trace(imageBuffer, { color: color }, (err, svg) => {
      if (err) {
        console.error('[Vectorize Error] Potrace trace failed:', err);
        return res.status(500).json({ error: 'Gagal melakukan tracing vektor gambar.' });
      }

      res.json({ svg });
    });
  } catch (err) {
    console.error('[Vectorize Error] Exception:', err);
    res.status(500).json({ error: 'Terjadi kesalahan sistem saat memproses vektor.' });
  }
});

const CONFIG_PATH = path.join(__dirname, 'smtp_config.json');

function loadSmtpConfig() {
  let config = { host: '', port: 465, user: '', pass: '' };
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const data = fs.readFileSync(CONFIG_PATH, 'utf8');
      config = { ...config, ...JSON.parse(data) };
    }
  } catch (err) {
    console.error('Error loading smtp_config.json:', err);
  }
  return config;
}

function saveSmtpConfig(config) {
  try {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('Error saving smtp_config.json:', err);
    return false;
  }
}

// Get SMTP config
app.get('/api/smtp-config', (req, res) => {
  const config = loadSmtpConfig();
  res.json({
    host: config.host || process.env.SMTP_HOST || 'smtp.gmail.com',
    port: config.port || (process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 465),
    user: config.user || process.env.SMTP_USER || '',
    hasPassword: !!(config.pass || process.env.SMTP_PASS)
  });
});

// Update SMTP config
app.post('/api/smtp-config', (req, res) => {
  const { host, port, user, password } = req.body;
  const current = loadSmtpConfig();

  const updated = {
    host: host || 'smtp.gmail.com',
    port: parseInt(port, 10) || 465,
    user: user || '',
    pass: (password && password !== '••••••••') ? password : (current.pass || process.env.SMTP_PASS || '')
  };

  if (saveSmtpConfig(updated)) {
    res.json({ success: true });
  } else {
    res.status(500).json({ error: 'Gagal menyimpan konfigurasi ke smtp_config.json.' });
  }
});

// Test SMTP config
app.post('/api/smtp-config/test', async (req, res) => {
  const { host, port, user, password, testRecipient } = req.body;
  const current = loadSmtpConfig();

  const testHost = host || current.host || process.env.SMTP_HOST || 'smtp.gmail.com';
  const testPort = parseInt(port, 10) || current.port || (process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : 465);
  const testUser = user || current.user || process.env.SMTP_USER || '';
  const testPass = (password && password !== '••••••••') ? password : (current.pass || process.env.SMTP_PASS || '');
  const recipient = testRecipient || testUser;

  if (!testUser || !testPass) {
    return res.status(400).json({ error: 'Email Pengirim dan Kata Sandi wajib diisi untuk melakukan pengujian.' });
  }

  try {
    const transporter = nodemailer.createTransport({
      host: testHost,
      port: testPort,
      secure: testPort === 465,
      auth: {
        user: testUser,
        pass: testPass
      },
      tls: {
        rejectUnauthorized: false
      }
    });

    await transporter.sendMail({
      from: `"buatlogoo Test" <${testUser}>`,
      to: recipient,
      subject: 'Tes Koneksi SMTP buatlogoo',
      html: `
        <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #e4e4e7; border-radius: 12px; background-color: #ffffff;">
          <h2 style="font-size: 20px; font-weight: 800; color: #10b981; margin-bottom: 5px;">Koneksi SMTP Berhasil!</h2>
          <p style="font-size: 14px; color: #71717a; margin-top: 0;">Selamat! Konfigurasi SMTP Anda telah terhubung dengan sukses ke buatlogoo backend server.</p>
          <hr style="border: 0; border-top: 1px solid #e4e4e7; margin: 20px 0;" />
          <p style="font-size: 12px; color: #71717a; margin-bottom: 4px;"><b>Detail Pengujian:</b></p>
          <ul style="font-size: 12px; color: #71717a; padding-left: 20px; margin-top: 0;">
            <li>Host: ${testHost}</li>
            <li>Port: ${testPort}</li>
            <li>User: ${testUser}</li>
          </ul>
        </div>
      `
    });

    res.json({ success: true });
  } catch (error) {
    console.error('[SMTP Test Error]:', error);
    res.status(500).json({ error: error.message || 'Koneksi SMTP gagal.' });
  }
});

// Send real verification OTP email
app.post('/api/send-otp', async (req, res) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return res.status(400).json({ error: 'Email and OTP are required.' });
  }

  // Load configuration from local config file
  const config = loadSmtpConfig();
  const smtpHost = config.host || process.env.SMTP_HOST;
  const smtpPort = config.port || (process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT, 10) : undefined);
  const smtpUser = config.user || process.env.SMTP_USER;
  const smtpPass = config.pass || process.env.SMTP_PASS;

  // 1. If SMTP is fully configured, try to send using SMTP
  if (smtpUser && smtpPass && smtpHost && smtpPort) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass
        },
        tls: {
          rejectUnauthorized: false
        }
      });

      const mailOptions = {
        from: `"buatlogoo" <${smtpUser}>`,
        to: email,
        subject: 'Kode Verifikasi Pendaftaran Akun buatlogoo',
        html: `
          <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #e4e4e7; border-radius: 12px; background-color: #ffffff;">
            <h2 style="font-size: 20px; font-weight: 800; color: #09090b; margin-bottom: 5px;">Verifikasi Email Anda</h2>
            <p style="font-size: 14px; color: #71717a; margin-top: 0; margin-bottom: 20px;">Selamat datang di buatlogoo! Gunakan kode verifikasi (OTP) di bawah ini untuk menyelesaikan pendaftaran akun Anda.</p>
            
            <div style="background-color: #f4f4f5; padding: 15px; border-radius: 8px; text-align: center; margin-bottom: 20px;">
              <span style="font-family: monospace; font-size: 24px; font-weight: 800; letter-spacing: 4px; color: #09090b;">${otp}</span>
            </div>

            <p style="font-size: 11px; color: #a1a1aa; margin-bottom: 0;">Kode ini hanya berlaku untuk sesi pendaftaran saat ini. Jika Anda tidak merasa melakukan pendaftaran, silakan abaikan email ini.</p>
          </div>
        `
      };

      console.log(`[SMTP] Sending OTP to ${email}...`);
      await transporter.sendMail(mailOptions);
      return res.json({ success: true });

    } catch (error) {
      console.error('[SMTP Error] SMTP failed, falling back to FormSubmit:', error.message);
    }
  }

  // 2. Fallback: Send email via FormSubmit (No key required, instant delivery!)
  try {
    console.log(`[FormSubmit] Sending OTP ${otp} to ${email}...`);
    
    const response = await axios.post(`https://formsubmit.co/ajax/${email}`, {
      _subject: 'Kode Verifikasi Pendaftaran Akun buatlogoo',
      name: 'buatlogoo',
      message: `Selamat datang di buatlogoo! Gunakan kode verifikasi (OTP) berikut untuk menyelesaikan pendaftaran akun Anda: ${otp}`
    }, {
      headers: {
        'Referer': 'http://localhost:5173/',
        'Origin': 'http://localhost:5173/'
      }
    });

    if (response.data && response.data.success === 'true') {
      console.log(`[FormSubmit] Email sent successfully to ${email}`);
      return res.json({ success: true });
    } else {
      throw new Error(response.data.message || 'Gagal mengirim email.');
    }

  } catch (error) {
    console.error('[FormSubmit Error]:', error.message);
    let errorMsg = 'Gagal mengirimkan email verifikasi. Pastikan koneksi internet Anda aktif.';
    
    // Check if error response details contain activation info
    if (error.response && error.response.data && typeof error.response.data.message === 'string') {
      const msg = error.response.data.message;
      if (msg.includes('needs Activation') || msg.includes('Activate')) {
        errorMsg = 'FormSubmit telah mengirimkan email aktivasi pertam kali ke diogilbran564@gmail.com. Silakan buka inbox/spam email Anda, klik tombol aktivasi hijau, lalu klik tombol Daftar kembali di sini.';
      } else {
        errorMsg = `FormSubmit Error: ${msg}`;
      }
    } else if (error.message && (error.message.includes('needs Activation') || error.message.includes('Activate'))) {
      errorMsg = 'FormSubmit telah mengirimkan email aktivasi pertam kali ke diogilbran564@gmail.com. Silakan buka inbox/spam email Anda, klik tombol aktivasi hijau, lalu klik tombol Daftar kembali di sini.';
    }

    return res.status(500).json({ error: errorMsg });
  }
});

app.listen(PORT, () => {
  console.log(`========================================`);
  console.log(`  buatlogoo Backend Active (ComfyUI)   `);
  console.log(`  Endpoint health: http://localhost:${PORT}/api/health `);
  console.log(`========================================`);
});
