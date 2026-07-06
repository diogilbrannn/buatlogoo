const podId = '4ekik70unzj09r';
const baseUrl = `https://${podId}-3000.proxy.runpod.net`;

async function diagnose() {
  console.log(`========================================`);
  console.log(`Probing New ComfyUI API on Port 3000...`);
  console.log(`========================================\n`);

  const endpoints = ['', '/system_stats', '/object_info', '/prompt'];

  for (const endpoint of endpoints) {
    const url = `${baseUrl}${endpoint}`;
    console.log(`Probing: ${url}`);
    try {
      const res = await fetch(url, { 
        method: endpoint === '/prompt' ? 'POST' : 'GET',
        headers: { 'Content-Type': 'application/json' },
        body: endpoint === '/prompt' ? JSON.stringify({}) : undefined,
        signal: AbortSignal.timeout(5000) 
      });
      const text = await res.text();
      console.log(`  --> Status: ${res.status} (${res.statusText})`);
      console.log(`  --> Length: ${text.length} bytes`);
      console.log(`  --> Preview: "${text.substring(0, 100).replace(/\n/g, ' ')}..."`);
    } catch (err) {
      console.log(`  --> Request failed: ${err.message}`);
    }
    console.log(`----------------------------------------`);
  }
}

diagnose();
