// apps/web/tests/mascot-and-folders.test.ts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  listAllReferencedMascotAssets,
  pickContextualMascotAsset,
  pickMascotAsset,
} from '../src/mascot/mascotPools.ts';
import type { MascotMood } from '../src/types/todo.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../public');
const SRC_DIR = path.resolve(__dirname, '../src');
const WIDGET_DIR = path.resolve(
  __dirname,
  '../android/app/src/main/kotlin/com/zento/app/widget',
);
const ANDROID_DRAWABLE_DIR = path.resolve(
  __dirname,
  '../android/app/src/main/res/drawable-nodpi',
);

const ALL_MOODS: MascotMood[] = [
  'idle',
  'supportive',
  'observative',
  'happy',
  'celebratory',
  'sad',
  'scolding',
  'angry',
  'devastated',
];

function collectSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectSourceFiles(full));
    else if (/\.(ts|tsx|css|html)$/.test(entry.name)) out.push(full);
  }
  return out;
}

test('every mascot asset referenced in mascotPools.ts exists on disk', () => {
  const assets = listAllReferencedMascotAssets();
  assert.ok(assets.length >= 60, `Expected >= 60 assets (56 static + 4 anim), got ${assets.length}`);

  const missing: string[] = [];
  for (const relUrl of assets) {
    const filePath = path.join(PUBLIC_DIR, relUrl.replace(/^\//, ''));
    if (!fs.existsSync(filePath)) missing.push(relUrl);
  }
  assert.deepEqual(missing, [], `Missing mascot assets: ${missing.join(', ')}`);

  // Animated WebPs must stay lean (<= 350 KB each)
  for (const relUrl of assets.filter((a) => a.endsWith('-anim.webp'))) {
    const filePath = path.join(PUBLIC_DIR, relUrl.replace(/^\//, ''));
    const size = fs.statSync(filePath).size;
    assert.ok(size <= 350 * 1024, `${relUrl} is ${(size / 1024).toFixed(1)} KB (> 350 KB)`);
  }
});

test('pool selection never repeats back-to-back and honors contextual triggers', () => {
  for (const profile of ['personal', 'work'] as const) {
    for (const mood of ALL_MOODS) {
      let prev: string | undefined;
      for (let i = 0; i < 8; i += 1) {
        const picked = pickMascotAsset({ profile, mood, seed: i * 17 + 3, previousSlug: prev });
        if (prev) {
          assert.notEqual(
            picked.slug,
            prev,
            `${profile}/${mood} repeated ${picked.slug} back-to-back on step ${i}`,
          );
        }
        prev = picked.slug;
      }
    }
  }

  // Contextual: streak >= 3 prioritizes streak-guardian in celebratory
  const streakPick = pickContextualMascotAsset({
    profile: 'personal',
    mood: 'celebratory',
    context: { streakCount: 5 },
  });
  assert.equal(streakPick.slug, 'streak-guardian');

  // Contextual: recentSnooze prioritizes snooze-master in scolding
  const snoozePick = pickContextualMascotAsset({
    profile: 'work',
    mood: 'scolding',
    context: { recentSnooze: true },
  });
  assert.equal(snoozePick.slug, 'snooze-master');

  // Contextual: reducedMotion replaces *-anim with static WebP
  const reducedCelebratory = pickContextualMascotAsset({
    profile: 'personal',
    mood: 'celebratory',
    reducedMotion: true,
    context: { streakCount: 0 },
  });
  assert.equal(reducedCelebratory.animated, false);
  assert.ok(!reducedCelebratory.slug.endsWith('-anim'));
});

test('WidgetUpdater.kt maps supportive, observative, and devastated to dedicated drawables', () => {
  const updaterSrc = fs.readFileSync(path.join(WIDGET_DIR, 'WidgetUpdater.kt'), 'utf8');
  for (const mood of ['supportive', 'observative', 'devastated']) {
    assert.match(
      updaterSrc,
      new RegExp(`"${mood}"\\s*->\\s*if\\s*\\(isWork\\)\\s*R\\.drawable\\.img_panda_work_${mood}\\s+else\\s+R\\.drawable\\.img_panda_${mood}`),
      `WidgetUpdater.kt must map ${mood} to dedicated drawables`,
    );
    assert.ok(
      fs.existsSync(path.join(ANDROID_DRAWABLE_DIR, `img_panda_${mood}.webp`)),
      `Missing img_panda_${mood}.webp`,
    );
    assert.ok(
      fs.existsSync(path.join(ANDROID_DRAWABLE_DIR, `img_panda_work_${mood}.webp`)),
      `Missing img_panda_work_${mood}.webp`,
    );
  }
});

test('zero UTF-8 mojibake hits across apps/web/src/', () => {
  const mojibakePatterns = [
    /\u00c3\u00a2/,
    /\u00c3\u00a9/,
    /\u00c3\u00b7/,
    /\u00e2\u20ac/,
    /\u00e2\u0153/,
    /\u00c2\u00b7/,
    /\ufffd/,
  ];
  const hits: string[] = [];
  for (const file of collectSourceFiles(SRC_DIR)) {
    const text = fs.readFileSync(file, 'utf8');
    for (const pat of mojibakePatterns) {
      if (pat.test(text)) {
        hits.push(`${path.relative(SRC_DIR, file)} matched ${pat}`);
      }
    }
  }
  assert.deepEqual(hits, [], `UTF-8 mojibake found: ${hits.join('; ')}`);
});
