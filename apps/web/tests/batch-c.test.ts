// apps/web/tests/batch-c.test.ts
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');
const WEB_ROOT = path.resolve(__dirname, '..');
const WEB_SRC = path.join(WEB_ROOT, 'src');
const ANDROID_MAIN = path.join(WEB_ROOT, 'android/app/src/main');

function walkFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else {
      results.push(full);
    }
  }
  return results;
}

test('C1: zero low-contrast Light-mode color classes and deepened Glance palettes', () => {
  const srcFiles = walkFiles(WEB_SRC).filter((f) => /\.(ts|tsx|css)$/.test(f));
  for (const file of srcFiles) {
    const content = fs.readFileSync(file, 'utf8');
    const rel = path.relative(WEB_ROOT, file);
    assert.doesNotMatch(content, /\btext-amber-600\b/, `${rel} must not use text-amber-600`);
    assert.doesNotMatch(content, /\btext-emerald-600\b/, `${rel} must not use text-emerald-600`);
    assert.doesNotMatch(content, /\btext-rose-500\b/, `${rel} must not use text-rose-500`);
  }

  const glanceKt = fs.readFileSync(
    path.join(ANDROID_MAIN, 'kotlin/com/zento/app/widget/ZentoGlanceWidget.kt'),
    'utf8',
  );
  assert.match(glanceKt, /val accentText:\s*Color/);
  assert.match(glanceKt, /accentText\s*=\s*Color\(0xFFA78BFA\)/);
  assert.match(glanceKt, /accentText\s*=\s*Color\(0xFF34D399\)/);
  assert.match(glanceKt, /else\s*->\s*ColorProvider\(p\.accentText\)/);
  assert.match(glanceKt, /\+ Tap to seal[\s\S]*?ColorProvider\(p\.accentText\)/);

  const happyXml = fs.readFileSync(
    path.join(ANDROID_MAIN, 'res/drawable/bg_widget_mood_happy.xml'),
    'utf8',
  );
  assert.match(happyXml, /startColor="#14532D"/);
  assert.match(happyXml, /centerColor="#0F766E"/);
  assert.match(happyXml, /endColor="#0369A1"/);

  const celebXml = fs.readFileSync(
    path.join(ANDROID_MAIN, 'res/drawable/bg_widget_mood_celebratory.xml'),
    'utf8',
  );
  assert.match(celebXml, /startColor="#047857"/);
  assert.match(celebXml, /centerColor="#0F766E"/);
  assert.match(celebXml, /endColor="#0369A1"/);
});

test('C2: 360px layout compaction and Android widget min-resize safety', () => {
  const header = fs.readFileSync(path.join(WEB_SRC, 'components/AppHeader.tsx'), 'utf8');
  assert.match(header, /hidden[\s\S]*min-\[380px\]:inline-flex/);

  const syncPanel = fs.readFileSync(path.join(WEB_SRC, 'components/SyncPanel.tsx'), 'utf8');
  assert.match(syncPanel, /label:\s*'Device'/);
  assert.doesNotMatch(syncPanel, /Device & Widgets/);

  const vault = fs.readFileSync(path.join(WEB_SRC, 'components/VaultView.tsx'), 'utf8');
  assert.match(vault, /<span>Ideas<\/span>/);
  assert.doesNotMatch(vault, /Ideas \/ Scratchpad/);

  const editSheet = fs.readFileSync(path.join(WEB_SRC, 'components/TaskEditSheet.tsx'), 'utf8');
  assert.match(editSheet, /afternoon:\s*'Midday'/);
  assert.match(editSheet, /WINDOW_CHIP_LABEL\[opt\.value\]/);

  const widgetInfo = fs.readFileSync(
    path.join(ANDROID_MAIN, 'res/xml/zento_widget_info.xml'),
    'utf8',
  );
  assert.match(widgetInfo, /android:minResizeWidth="220dp"/);

  const streakKt = fs.readFileSync(
    path.join(ANDROID_MAIN, 'kotlin/com/zento/app/widget/ZentoStreakWidget.kt'),
    'utf8',
  );
  assert.match(streakKt, /maxLines\s*=\s*2/);
  assert.match(streakKt, /fillMaxWidth\(\)\.defaultWeight\(\)/);
  assert.doesNotMatch(streakKt, /\.size\(108\.dp\)/);
});

test('C3/C4: single 30s clock, 6-shard low-memory shatter guard, toggle track, scroll hint & PandaMascot displaySlug', () => {
  const srcFiles = walkFiles(WEB_SRC).filter((f) => /\.(ts|tsx)$/.test(f));
  const intervalHits = srcFiles.filter((f) =>
    /setInterval\([\s\S]*?30_000/.test(fs.readFileSync(f, 'utf8')),
  );
  assert.deepEqual(
    intervalHits.map((f) => path.relative(WEB_SRC, f).replace(/\\/g, '/')),
    ['App.tsx'],
  );

  const shatter = fs.readFileSync(path.join(WEB_SRC, 'components/GlassShatterOverlay.tsx'), 'utf8');
  assert.equal((shatter.match(/clip:\s*'polygon\(/g) ?? []).length, 6);
  assert.match(shatter, /deviceMemory/);
  assert.match(shatter, /<=\s*4/);

  const deviceView = fs.readFileSync(
    path.join(WEB_SRC, 'components/sync/DeviceWidgetsView.tsx'),
    'utf8',
  );
  assert.match(deviceView, /bg-current\/15/);

  const today = fs.readFileSync(path.join(WEB_SRC, 'components/TodayFolderView.tsx'), 'utf8');
  assert.match(today, /pointer-events-none[\s\S]*bg-gradient-to-l/);

  const panda = fs.readFileSync(path.join(WEB_SRC, 'components/PandaMascot.tsx'), 'utf8');
  assert.match(panda, /const displaySlug = prefersReduced/);
  assert.match(panda, /pose:\s*\$\{displaySlug\}/);
  assert.match(panda, /alt=\{`Zen the Panda \(\$\{profile\} \$\{mood\} - \$\{displaySlug\}\)`\}/);
  assert.doesNotMatch(panda, /pose:\s*\$\{resolvedAsset\.slug\}/);
});

test('C5/C6: dead template assets deleted, zero data-no-tab-swipe, 6ms snooze haptic & <= 350 lines/file', () => {
  for (const dead of [
    'src/assets/hero.png',
    'src/assets/react.svg',
    'src/assets/vite.svg',
    'public/icons.svg',
  ]) {
    assert.equal(fs.existsSync(path.join(WEB_ROOT, dead)), false, `${dead} must be deleted`);
  }

  const srcFiles = walkFiles(WEB_SRC).filter((f) => /\.(ts|tsx|css)$/.test(f));
  for (const file of srcFiles) {
    const content = fs.readFileSync(file, 'utf8');
    const rel = path.relative(WEB_ROOT, file);
    assert.doesNotMatch(content, /data-no-tab-swipe/, `${rel} must not contain data-no-tab-swipe`);
    const lines = content.split(/\r?\n/).length;
    assert.ok(lines <= 350, `${rel} exceeds 350 lines (${lines})`);
  }

  const swipeRow = fs.readFileSync(path.join(WEB_SRC, 'components/SwipeTaskRow.tsx'), 'utf8');
  assert.match(swipeRow, /navigator\.vibrate\?\.\(6\)/);
});

test('permanent UX ideology rules exist and are SHA-256 byte-identical across .agents and .cursor', () => {
  const agentsRule = fs.readFileSync(path.join(REPO_ROOT, '.agents/rules/zento-ux-ideology.md'));
  const cursorRule = fs.readFileSync(path.join(REPO_ROOT, '.cursor/rules/zento-ux-ideology.mdc'));
  const agentsHash = crypto.createHash('sha256').update(agentsRule).digest('hex');
  const cursorHash = crypto.createHash('sha256').update(cursorRule).digest('hex');
  assert.equal(agentsHash, cursorHash, 'Rule files must be byte-identical');
});
