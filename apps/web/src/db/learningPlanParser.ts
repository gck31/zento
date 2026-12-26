// apps/web/src/db/learningPlanParser.ts
import { normalizeDueWindow } from './prioritySort.ts';
import { fromDateInputValue } from './recurrence.ts';
import type { DueWindow } from '../types/todo.ts';

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MD_STEP_RE = /^\s*(?:[-*]\s*\[[ xX]\]|\d+[.)])\s+(.+?)\s*$/;

export interface ParsedPlanStep {
  planStepKey: string;
  planOrder: number;
  title: string;
  notes?: string;
  dueAt?: string;
  dueWindow?: DueWindow;
  planContentHash: string;
}

export const AI_PLAN_PROMPT_TEMPLATE = `Create a structured Zento learning plan as JSON (no extra commentary) for the goal below.
Use this exact schema:
{
  "steps": [
    {
      "key": "short-stable-slug",
      "title": "Actionable step title",
      "notes": "Concise guidance or resource hint",
      "dueAt": "YYYY-MM-DD",
      "dueWindow": "morning | afternoon | evening | night"
    }
  ]
}
Keep keys stable across future updates so unchanged steps stay checked off.
Goal: <describe your goal and target timeline here>`;

function normalizeText(value: string | undefined): string {
  return (value ?? '').replace(/\r\n/g, '\n').trim().replace(/[ \t]+/g, ' ');
}

/** Deterministic synchronous dual-lane FNV-1a hex hash of normalized title + notes. */
export function computePlanContentHash(title: string, notes?: string): string {
  const payload = `${normalizeText(title)}\n${normalizeText(notes)}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < payload.length; i += 1) {
    const code = payload.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= code ^ (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export function slugifyStepKey(raw: string): string {
  const slug = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || 'step';
}

function makeUniqueKey(base: string, used: Set<string>): string {
  const clean = slugifyStepKey(base);
  if (!used.has(clean)) {
    used.add(clean);
    return clean;
  }
  let suffix = 2;
  while (used.has(`${clean}-${suffix}`)) suffix += 1;
  const key = `${clean}-${suffix}`;
  used.add(key);
  return key;
}

function parseDueInput(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (DATE_ONLY_RE.test(trimmed)) return fromDateInputValue(trimmed);
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

function buildStep(
  raw: { key?: unknown; title: string; notes?: unknown; dueAt?: unknown; dueWindow?: unknown },
  index: number,
  usedKeys: Set<string>,
): ParsedPlanStep {
  const title = normalizeText(raw.title);
  const notes =
    typeof raw.notes === 'string' && normalizeText(raw.notes)
      ? normalizeText(raw.notes)
      : undefined;
  const rawKey = typeof raw.key === 'string' && raw.key.trim() ? raw.key : title;
  const planStepKey = makeUniqueKey(rawKey, usedKeys);
  const dueAt = parseDueInput(raw.dueAt);
  const dueWindow = dueAt ? normalizeDueWindow(raw.dueWindow) : undefined;
  return {
    planStepKey,
    planOrder: index + 1,
    title,
    notes,
    dueAt,
    dueWindow,
    planContentHash: computePlanContentHash(title, notes),
  };
}

function parseJsonPlan(trimmed: string): ParsedPlanStep[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new Error('Invalid JSON plan format. Check commas, quotes, and brackets.');
  }
  const rawSteps = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { steps?: unknown }).steps)
      ? (parsed as { steps: unknown[] }).steps
      : null;
  if (!rawSteps) {
    throw new Error('JSON plan must be { "steps": [...] } or a JSON array of steps.');
  }
  const usedKeys = new Set<string>();
  const out: ParsedPlanStep[] = [];
  for (const entry of rawSteps) {
    if (!entry || typeof entry !== 'object') {
      throw new Error('Each plan step must be an object with a non-empty "title".');
    }
    const obj = entry as Record<string, unknown>;
    if (typeof obj.title !== 'string' || !normalizeText(obj.title)) {
      throw new Error('Each plan step must include a non-empty "title".');
    }
    out.push(
      buildStep(
        {
          key: obj.key,
          title: obj.title,
          notes: obj.notes,
          dueAt: obj.dueAt ?? obj.due,
          dueWindow: obj.dueWindow,
        },
        out.length,
        usedKeys,
      ),
    );
  }
  if (out.length === 0) throw new Error('Plan contains zero valid steps.');
  return out;
}

function parseMarkdownPlan(trimmed: string): ParsedPlanStep[] {
  const usedKeys = new Set<string>();
  const out: ParsedPlanStep[] = [];

  for (const line of trimmed.split(/\r?\n/)) {
    const match = line.match(MD_STEP_RE);
    if (!match) continue;
    const parts = match[1].split('|').map((p) => p.trim());
    const title = normalizeText(parts[0]);
    if (!title) continue;

    let dueAt: string | undefined;
    let notesParts: string[] = [];
    if (parts.length >= 2) {
      if (DATE_ONLY_RE.test(parts[1])) {
        dueAt = parts[1];
        notesParts = parts.slice(2);
      } else {
        notesParts = parts.slice(1);
      }
    }
    const notes = notesParts.filter(Boolean).join(' · ') || undefined;
    out.push(buildStep({ title, notes, dueAt }, out.length, usedKeys));
  }

  if (out.length === 0) {
    throw new Error(
      'No steps found. Paste JSON ({ "steps": [...] }) or Markdown checklist lines (- [ ] Title | YYYY-MM-DD | notes).',
    );
  }
  return out;
}

export function parseLearningPlan(input: string): ParsedPlanStep[] {
  const trimmed = input.trim();
  if (!trimmed) throw new Error('Paste a JSON or Markdown plan to preview changes.');
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    return parseJsonPlan(trimmed);
  }
  return parseMarkdownPlan(trimmed);
}
