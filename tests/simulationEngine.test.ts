import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { SqliteStore } from '../server/src/db/sqliteStore.ts';
import { SimulationEngine } from '../server/src/orchestrator/SimulationEngine.ts';

function createTempEngine() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'simuoffice-test-'));
  const dbPath = path.join(tmpDir, 'test.db');
  const outDir = path.join(tmpDir, 'output');
  const store = new SqliteStore(dbPath);
  const engine = new SimulationEngine({
    store,
    outputDir: outDir,
    onSnapshot: () => {},
    onTickPositions: () => {},
  });
  return { engine, store, tmpDir };
}

test('SimulationEngine initializes all 4 core agents in their PRD zones plus 6 non-task ambient staff', () => {
  const { engine, store, tmpDir } = createTempEngine();
  try {
    const snap = engine.getSnapshot();
    assert.equal(Object.keys(snap.agents).length, 4);
    assert.equal(snap.ambientEmployees.length, 6);
    assert.equal(snap.tickets.length, 0);
    assert.equal(snap.agents.rafi.zone, 'manager_office');
    assert.equal(snap.agents.nadya.zone, 'dev_bullpen');
    assert.equal(snap.agents.dimas.zone, 'dev_bullpen');
    assert.equal(snap.agents.arga.zone, 'dev_bullpen');
    assert.equal(snap.brainMode, 'placeholder_scripted');
  } finally {
    engine.stop();
    store.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('SimulationEngine persists edited system prompts and executes manual actions', () => {
  const { engine, store, tmpDir } = createTempEngine();
  try {
    engine.handleCommand({
      type: 'update_agent_prompt',
      agentId: 'dimas',
      systemPrompt: 'Custom prompt untuk Dimas Frontend.',
    });

    const saved = store.getSavedPrompts();
    assert.equal(saved.dimas, 'Custom prompt untuk Dimas Frontend.');

    engine.handleCommand({
      type: 'manual_agent_action',
      agentId: 'arga',
      action: 'grab_coffee',
    });

    const snap = engine.getSnapshot();
    assert.equal(snap.agents.arga.status, 'walking');
    assert.ok(snap.agents.arga.path.length > 0);
  } finally {
    engine.stop();
    store.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('SimulationEngine accepts a mission and updates mission phase and activities', () => {
  const { engine, store, tmpDir } = createTempEngine();
  try {
    engine.handleCommand({
      type: 'submit_mission',
      missionText: 'Bangun halaman waitlist produk SaaS.',
    });
    const snap = engine.getSnapshot();
    assert.equal(snap.missionPhase, 'planning');
    assert.equal(snap.missionText, 'Bangun halaman waitlist produk SaaS.');
    assert.ok(snap.activities.some((a) => a.message.includes('Rafi Rachmawan')));
  } finally {
    engine.stop();
    store.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
