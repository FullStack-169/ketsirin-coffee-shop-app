import { spawn, execSync } from 'node:child_process';
import assert from 'node:assert';

const PORT = 3099;
const BASE_URL = `http://localhost:${PORT}`;

console.log('=== Starting Coffee Shop Smoke Test ===');

const server = spawn('node', ['server.js'], {
  cwd: './backend',
  env: { ...process.env, PORT: String(PORT) },
  stdio: 'pipe'
});

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runTests() {
  try {
    await wait(1500);

    // 1. Backend start & GET /health
    const healthRes = await fetch(`${BASE_URL}/health`);
    assert.strictEqual(healthRes.status, 200, 'GET /health must return 200');
    const healthData = await healthRes.json();
    assert.strictEqual(healthData.status, 'ok', 'Health status must be ok');
    console.log('[PASS] 1. Backend started & GET /health -> 200 OK');

    // 2. GET /api/menu
    const menuRes = await fetch(`${BASE_URL}/api/menu`);
    assert.strictEqual(menuRes.status, 200, 'GET /api/menu must return 200');
    const menuData = await menuRes.json();
    assert.ok(Array.isArray(menuData) && menuData.length > 0, 'Menu list must not be empty');
    console.log(`[PASS] 2. GET /api/menu -> 200 OK (${menuData.length} items)`);

    // 3. Invalid POST -> 400
    const invalidRes = await fetch(`${BASE_URL}/api/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ coffeeId: 'c1', customerName: '' })
    });
    assert.strictEqual(invalidRes.status, 400, 'Invalid POST /api/orders must return 400');
    console.log('[PASS] 3. Invalid POST /api/orders -> 400 Bad Request');

    // 4. Frontend build
    console.log('[INFO] Running frontend production build...');
    execSync('npm run build', { stdio: 'pipe' });
    console.log('[PASS] 4. Frontend build (vite build) -> Success');

    console.log('=== All Smoke Tests Passed! ===');
    process.exitCode = 0;
  } catch (err) {
    console.error('[FAIL] Smoke Test Error:', err.message);
    process.exitCode = 1;
  } finally {
    server.kill();
  }
}

runTests();
