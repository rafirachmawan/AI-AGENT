const HEALTH_URL = 'http://127.0.0.1:3001/api/health';
const MAX_WAIT_MS = 20000;
const INTERVAL_MS = 150;

const start = Date.now();

async function waitForServer() {
  while (Date.now() - start < MAX_WAIT_MS) {
    try {
      const res = await fetch(HEALTH_URL);
      if (res.ok) {
        process.exit(0);
      }
    } catch {
      // Server not ready yet; retry quietly
    }
    await new Promise((resolve) => setTimeout(resolve, INTERVAL_MS));
  }
  console.error('[SimuOffice] Timeout menunggu Brain Server di port 3001.');
  process.exit(1);
}

waitForServer();
