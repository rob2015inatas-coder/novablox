/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const CHAT_SWEAR_BAN_DURATION_MS = 10 * 60 * 1000; // 10 minutes

export interface ChatModerationResult {
  isFlagged: boolean;
  redactedWord: string;
}

const EXACT_SWEAR_WORDS: string[] = [
  'fuck',
  'fucker',
  'fucking',
  'fucked',
  'fucks',
  'fuckhead',
  'fuckface',
  'motherfucker',
  'motherfucking',
  'mofo',
  'shit',
  'shitty',
  'shitting',
  'shits',
  'shithead',
  'bullshit',
  'dipshit',
  'bitch',
  'bitches',
  'bitching',
  'bitchy',
  'asshole',
  'arsehole',
  'ass',
  'asses',
  'dumbass',
  'jackass',
  'smartass',
  'bastard',
  'bastards',
  'cunt',
  'cunts',
  'dick',
  'dicks',
  'dickhead',
  'cock',
  'cocks',
  'cocksucker',
  'pussy',
  'pussies',
  'prick',
  'pricks',
  'slut',
  'sluts',
  'whore',
  'whores',
  'twat',
  'wanker',
  'bollocks',
  'douche',
  'douchebag',
  'nigger',
  'nigga',
  'faggot',
  'fag',
  'retard',
  'retarded',
  'stfu',
  'gtfo',
  'wtf',
  'kys',
  'fck',
  'fuk',
  'fuq',
  'sht',
  'btch',
  'cnt',
];

const PHRASE_PATTERNS: Array<{ pattern: RegExp; redacted: string }> = [
  { pattern: /\bf\s+u\b/i, redacted: 'f *' },
  { pattern: /\bf\s*[\*\#_]+\s*c?\s*k\b/i, redacted: 'f***' },
  { pattern: /\bs\s*h\s*[\*\#_!]+\s*t\b/i, redacted: 's***' },
  { pattern: /\bb\s*[\*\#_!]+\s*t\s*c\s*h\b/i, redacted: 'b****' },
  { pattern: /\ba[\*\#]{2,}(?:hole)?\b/i, redacted: 'a**' },
  { pattern: /\bc\s*[\*\#_]+\s*n\s*t\b/i, redacted: 'c***' },
  { pattern: /\bd\s*[\*\#_!]+\s*c\s*k\b/i, redacted: 'd***' },
];

const LEET_MAP: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  '$': 's',
  '!': 'i',
  '*': '',
  '#': '',
};

const EXACT_SWEAR_SET = new Set(EXACT_SWEAR_WORDS);

function normalizeToken(raw: string): string {
  const trimmedPunct = raw.toLowerCase().replace(/^[!.,;:?]+|[!.,;:?]+$/g, '');
  let normalized = '';
  for (const ch of trimmedPunct) {
    normalized += ch in LEET_MAP ? LEET_MAP[ch] : ch;
  }
  return normalized.replace(/[^a-z]/g, '');
}

function collapseRepeats(word: string): string {
  return word.replace(/(.)\1{2,}/g, '$1$1').replace(/(.)\1+/g, '$1');
}

function redactWord(raw: string): string {
  const cleaned = raw.trim();
  if (cleaned.length <= 1) return '*';
  return `${cleaned[0]}${'*'.repeat(Math.min(Math.max(cleaned.length - 1, 2), 6))}`;
}

export function detectProfanity(message: string): ChatModerationResult {
  const trimmed = message.trim();
  if (!trimmed) {
    return { isFlagged: false, redactedWord: '' };
  }

  // Check masked/spaced swear phrases first
  for (const { pattern, redacted } of PHRASE_PATTERNS) {
    if (pattern.test(trimmed)) {
      return { isFlagged: true, redactedWord: redacted };
    }
  }

  // Check individual word tokens (keeping internal !/@/$/*/# intact for leetspeak/masking detection)
  const tokens = trimmed.split(/[\s,.;:?()[\]{}"'\/\\|]+/).filter(Boolean);
  for (const token of tokens) {
    const rawLower = token.toLowerCase();
    // Skip short slash commands like /e
    if (rawLower.startsWith('/')) continue;

    // Preserve literal single-char symbols inside masked tokens like "f*ck" or "sh!t"
    const normalized = normalizeToken(rawLower);
    if (!normalized) continue;

    if (EXACT_SWEAR_SET.has(normalized)) {
      return { isFlagged: true, redactedWord: redactWord(normalized) };
    }

    const collapsedTwo = normalized.replace(/(.)\1{2,}/g, '$1$1');
    if (EXACT_SWEAR_SET.has(collapsedTwo)) {
      return { isFlagged: true, redactedWord: redactWord(collapsedTwo) };
    }

    const collapsedOne = collapseRepeats(normalized);
    if (EXACT_SWEAR_SET.has(collapsedOne)) {
      return { isFlagged: true, redactedWord: redactWord(collapsedOne) };
    }

    // Handle unambiguous stem matches (e.g., "fuckinggg", "bullshitting") without hitting safe words
    if (
      normalized.includes('motherfuck') ||
      normalized.includes('fuck') ||
      normalized.includes('bullshit') ||
      normalized.includes('dipshit') ||
      normalized.includes('shithead') ||
      normalized.includes('asshole') ||
      normalized.includes('dickhead') ||
      normalized.includes('cocksucker') ||
      normalized.includes('nigger') ||
      normalized.includes('faggot')
    ) {
      return { isFlagged: true, redactedWord: redactWord(normalized) };
    }
  }

  return { isFlagged: false, redactedWord: '' };
}
