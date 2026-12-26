import cfg from './dutch_dialects_config_v103.json';

export interface LimburgFlags {
  sjPalatalization: boolean; // st/sp/sm/sl -> sjt/sjp/sjm/sjl
  ichLexicon: boolean;       // ik->ich, brood->broed, bakkerij->bekkerie
  highlandVowels: boolean;   // aa->ao, warme->wèrme
  dropFinalEn: boolean;      // -en -> -e
}

export interface NorthHollandFlags {
  devoiceFricatives: boolean;   // v->f, z->s
  schToSk: boolean;             // sch -> sk
  westFrisianAe: boolean;       // aa -> èè (smaken->smèke, water->wèter)
  svarabhaktiAndDropN: boolean; // warme->warreme, -en -> -e
}

export type LimburgPresetId =
  | 'standard_limburg'
  | 'highland_enhanced'
  | 'maastricht_max'
  | 'custom';

export type NorthHollandPresetId =
  | 'west_frisian_rural'
  | 'amsterdam_coastal'
  | 'dyke_hyper_max'
  | 'custom';

export type DutchGender = 'female' | 'male';

export interface SharedDutchCoachState {
  n38Flags: LimburgFlags;
  n39Flags: NorthHollandFlags;
  n38Preset: LimburgPresetId;
  n39Preset: NorthHollandPresetId;
  n38Gender: DutchGender;
  n39Gender: DutchGender;
}

export interface DutchWordChip {
  original: string;
  compiled: string;
  changed: boolean;
  ruleTag?: string;
}

export interface DutchCompileOutput {
  standardText: string;
  dialectText: string;
  ttsText: string;
  appliedCount: number;
  chips: DutchWordChip[];
}

export interface DutchPresetMeta<TId extends string, TFlags> {
  id: TId;
  label: string;
  shortLabel: string;
  description: string;
  rate: number;
  flags: TFlags;
}

export const DUTCH_MIN_CHUNK_SPLIT_CHARS: number = cfg.chunkConfig.minChunkSplitChars;

export const LIMBURG_PRESETS: DutchPresetMeta<Exclude<LimburgPresetId, 'custom'>, LimburgFlags>[] = [
  {
    id: 'standard_limburg',
    label: '표준 림뷔르흐',
    shortLabel: '표준',
    description: '핵심 ich 어휘 + 어말 -en 탈락 중심의 부드러운 남부 림뷔르흐 낭독',
    rate: 0.96,
    flags: {
      sjPalatalization: false,
      ichLexicon: true,
      highlandVowels: false,
      dropFinalEn: true,
    },
  },
  {
    id: 'highland_enhanced',
    label: '고지대 강화 ★',
    shortLabel: '고지대 ★',
    description: 'sj 구개음화 + 고지대 모음(aa→ao/è) + ich 어휘 + -en 탈락 표준 균형',
    rate: 0.94,
    flags: {
      sjPalatalization: true,
      ichLexicon: true,
      highlandVowels: true,
      dropFinalEn: true,
    },
  },
  {
    id: 'maastricht_max',
    label: '🔥 마스트리흐트 극강',
    shortLabel: '🔥 극강',
    description: '4대 림뷔르흐 규칙 풀가동 + 0.92x 느긋한 남부 성조 억양 극대화',
    rate: 0.92,
    flags: {
      sjPalatalization: true,
      ichLexicon: true,
      highlandVowels: true,
      dropFinalEn: true,
    },
  },
];

export const NORTH_HOLLAND_PRESETS: DutchPresetMeta<
  Exclude<NorthHollandPresetId, 'custom'>,
  NorthHollandFlags
>[] = [
  {
    id: 'west_frisian_rural',
    label: '서프리슬란트 시골',
    shortLabel: '서프리슬란트',
    description: 'sch→sk 경음화 + aa→èè 전설화 + 삽입모음 중심의 서프리슬란트 시골 톤',
    rate: 0.96,
    flags: {
      devoiceFricatives: false,
      schToSk: true,
      westFrisianAe: true,
      svarabhaktiAndDropN: true,
    },
  },
  {
    id: 'amsterdam_coastal',
    label: '암스테르담 해안 ★',
    shortLabel: '암스테르담 ★',
    description: 'v→f/z→s 무성화 + sch→sk + aa→èè + 삽입모음·-en 탈락 해안 대표 톤',
    rate: 0.96,
    flags: {
      devoiceFricatives: true,
      schToSk: true,
      westFrisianAe: true,
      svarabhaktiAndDropN: true,
    },
  },
  {
    id: 'dyke_hyper_max',
    label: '🔥 북홀란드 방파제 극강',
    shortLabel: '🔥 방파제 극강',
    description: '4대 북홀란드 규칙 풀가동 + 0.94x 선명한 북해 해안 거친 마찰음 강조',
    rate: 0.94,
    flags: {
      devoiceFricatives: true,
      schToSk: true,
      westFrisianAe: true,
      svarabhaktiAndDropN: true,
    },
  },
];

export const DEFAULT_LIMBURG_FLAGS: LimburgFlags = {
  sjPalatalization: true,
  ichLexicon: true,
  highlandVowels: true,
  dropFinalEn: true,
};

export const DEFAULT_NORTH_HOLLAND_FLAGS: NorthHollandFlags = {
  devoiceFricatives: true,
  schToSk: true,
  westFrisianAe: true,
  svarabhaktiAndDropN: true,
};

export const DEFAULT_SHARED_DUTCH_COACH_STATE: SharedDutchCoachState = {
  n38Flags: { ...DEFAULT_LIMBURG_FLAGS },
  n39Flags: { ...DEFAULT_NORTH_HOLLAND_FLAGS },
  n38Preset: 'highland_enhanced',
  n39Preset: 'amsterdam_coastal',
  n38Gender: cfg.voices.N38.defaultGender as DutchGender,
  n39Gender: cfg.voices.N39.defaultGender as DutchGender,
};

export function isDutchBlockId(blockId?: string | null): blockId is 'N37' | 'N38' | 'N39' {
  const up = (blockId || '').toUpperCase();
  return up === 'N37' || up === 'N38' || up === 'N39';
}

export function resolveDutchVoiceConfig(
  blockId: 'N37' | 'N38' | 'N39',
  gender?: DutchGender,
  state?: Partial<SharedDutchCoachState>
): { voice: string; gender: DutchGender; rate: number; lang: string } {
  const voiceCfg = cfg.voices[blockId];
  const resolvedGender: DutchGender =
    gender ??
    (blockId === 'N38'
      ? state?.n38Gender ?? (voiceCfg.defaultGender as DutchGender)
      : blockId === 'N39'
      ? state?.n39Gender ?? (voiceCfg.defaultGender as DutchGender)
      : (voiceCfg.defaultGender as DutchGender));

  let rate = voiceCfg.rate;
  if (blockId === 'N38' && state?.n38Preset && state.n38Preset !== 'custom') {
    const preset = LIMBURG_PRESETS.find((p) => p.id === state.n38Preset);
    if (preset) rate = preset.rate;
  } else if (blockId === 'N39' && state?.n39Preset && state.n39Preset !== 'custom') {
    const preset = NORTH_HOLLAND_PRESETS.find((p) => p.id === state.n39Preset);
    if (preset) rate = preset.rate;
  }

  const voice = resolvedGender === 'male' ? voiceCfg.male : voiceCfg.female;
  return {
    voice,
    gender: resolvedGender,
    rate,
    lang: blockId === 'N38' ? 'nl-BE' : 'nl-NL',
  };
}

function preserveCase(orig: string, next: string): string {
  if (!orig || !next) return next;
  const isCap = orig[0] === orig[0].toUpperCase() && orig[0] !== orig[0].toLowerCase();
  return isCap ? next[0].toUpperCase() + next.slice(1) : next;
}

export function compileN38LimburgInteractive(
  standardText: string,
  flags: LimburgFlags
): DutchCompileOutput {
  const tokens = standardText.match(/[\p{L}]+|[^\p{L}]+/gu) || [];
  const chips: DutchWordChip[] = [];
  let appliedCount = 0;

  const outTokens = tokens.map((tok) => {
    if (!/^[\p{L}]+$/u.test(tok)) return tok;

    let cur = tok;
    const low = tok.toLowerCase();
    const tags: string[] = [];

    if (flags.ichLexicon && low in cfg.limburgLexicon) {
      cur = preserveCase(tok, (cfg.limburgLexicon as Record<string, string>)[low]);
      tags.push('어휘');
    }

    if (flags.highlandVowels && cur.toLowerCase() in cfg.limburgVowelMap) {
      cur = preserveCase(tok, (cfg.limburgVowelMap as Record<string, string>)[cur.toLowerCase()]);
      tags.push('고지대모음');
    }

    if (flags.sjPalatalization && /^s([tplmn])/i.test(cur)) {
      cur = cur.replace(/^(s)([tplmn])/i, '$1j$2');
      tags.push('sj구개음');
    }

    if (flags.dropFinalEn && cur.length > 4 && /[bcdfghjklmnpqrstvwxz]en$/i.test(cur)) {
      cur = cur.replace(/en$/i, 'e');
      tags.push('-en탈락');
    }

    const changed = cur !== tok;
    if (changed) appliedCount++;
    chips.push({ original: tok, compiled: cur, changed, ruleTag: tags.join('·') });
    return cur;
  });

  const dialectText = outTokens.join('');
  return {
    standardText,
    dialectText,
    ttsText: dialectText,
    appliedCount,
    chips,
  };
}

export function compileN39NorthHollandInteractive(
  standardText: string,
  flags: NorthHollandFlags
): DutchCompileOutput {
  const tokens = standardText.match(/[\p{L}]+|[^\p{L}]+/gu) || [];
  const chips: DutchWordChip[] = [];
  let appliedCount = 0;

  const outTokens = tokens.map((tok) => {
    if (!/^[\p{L}]+$/u.test(tok)) return tok;

    let cur = tok;
    const low = tok.toLowerCase();
    const tags: string[] = [];

    if (flags.westFrisianAe && low in cfg.northHollandFrisianMap) {
      cur = preserveCase(tok, (cfg.northHollandFrisianMap as Record<string, string>)[low]);
      tags.push('aa→èè');
    }

    if (flags.svarabhaktiAndDropN && cur.toLowerCase() in cfg.northHollandSvarabhaktiMap) {
      cur = preserveCase(tok, (cfg.northHollandSvarabhaktiMap as Record<string, string>)[cur.toLowerCase()]);
      tags.push('삽입모음');
    }

    if (flags.schToSk && /^sch/i.test(cur)) {
      cur = cur.replace(/^sch/i, (m) => (m[0] === 'S' ? 'Sk' : 'sk'));
      tags.push('sch→sk');
    }

    if (flags.devoiceFricatives) {
      if (/^v(?=[aeiouyèé])/i.test(cur)) {
        cur = cur.replace(/^v/i, (m) => (m === 'V' ? 'F' : 'f'));
        tags.push('v→f');
      }
      if (/^z(?=[aeiouyèé])/i.test(cur)) {
        cur = cur.replace(/^z/i, (m) => (m === 'Z' ? 'S' : 's'));
        tags.push('z→s');
      }
      if (cur.toLowerCase() === 'deze') {
        cur = preserveCase(cur, 'dese');
        tags.push('z→s');
      }
    }

    if (flags.svarabhaktiAndDropN && cur.length > 4 && /[bcdfghjklmnpqrstvwxz]en$/i.test(cur)) {
      cur = cur.replace(/en$/i, 'e');
      tags.push('-en탈락');
    }

    const changed = cur !== tok;
    if (changed) appliedCount++;
    chips.push({ original: tok, compiled: cur, changed, ruleTag: tags.join('·') });
    return cur;
  });

  const dialectText = outTokens.join('');
  return {
    standardText,
    dialectText,
    ttsText: dialectText,
    appliedCount,
    chips,
  };
}

export function compileDutchBlockInteractive(
  blockId: 'N37' | 'N38' | 'N39',
  standardText: string,
  state?: Partial<SharedDutchCoachState>
): DutchCompileOutput {
  const clean = (standardText || '').trim();
  if (blockId === 'N38') {
    return compileN38LimburgInteractive(clean, state?.n38Flags ?? DEFAULT_LIMBURG_FLAGS);
  }
  if (blockId === 'N39') {
    return compileN39NorthHollandInteractive(clean, state?.n39Flags ?? DEFAULT_NORTH_HOLLAND_FLAGS);
  }
  const tokens = clean.match(/[\p{L}]+/gu) || [];
  return {
    standardText: clean,
    dialectText: clean,
    ttsText: clean,
    appliedCount: 0,
    chips: tokens.map((tok) => ({
      original: tok,
      compiled: tok,
      changed: false,
      ruleTag: '',
    })),
  };
}

export function getDutchPresetForLimburgFlags(flags: LimburgFlags): LimburgPresetId {
  const exact = LIMBURG_PRESETS.find(
    (p) =>
      p.id !== 'maastricht_max' &&
      p.flags.sjPalatalization === flags.sjPalatalization &&
      p.flags.ichLexicon === flags.ichLexicon &&
      p.flags.highlandVowels === flags.highlandVowels &&
      p.flags.dropFinalEn === flags.dropFinalEn
  );
  return exact ? exact.id : 'custom';
}

export function getDutchPresetForNorthHollandFlags(flags: NorthHollandFlags): NorthHollandPresetId {
  const exact = NORTH_HOLLAND_PRESETS.find(
    (p) =>
      p.id !== 'dyke_hyper_max' &&
      p.flags.devoiceFricatives === flags.devoiceFricatives &&
      p.flags.schToSk === flags.schToSk &&
      p.flags.westFrisianAe === flags.westFrisianAe &&
      p.flags.svarabhaktiAndDropN === flags.svarabhaktiAndDropN
  );
  return exact ? exact.id : 'custom';
}
