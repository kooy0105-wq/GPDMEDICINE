import nRules from './n_blocks_dialect_p2g_rules_v103.json';
import {
  compileN38LimburgInteractive,
  compileN39NorthHollandInteractive,
  DEFAULT_LIMBURG_FLAGS,
  DEFAULT_NORTH_HOLLAND_FLAGS,
} from '../dutch/dutchDialectCompiler';

export type NDialectId =
  | 'n37_nl_std'
  | 'n38_nl_limburg'
  | 'n39_nl_nholland'
  | 'n40_sv_dalarna'
  | 'n41_no_nord'
  | 'n42_fi_savo'
  | 'n43_ru_pomor'
  | 'n44_et_q3'
  | 'n45_ch_valais'
  | 'n46_el_koine'
  | 'n47_he_biblical'
  | 'n48_lv_riga_female'
  | 'n49_lt_crown';

export interface NDialectCompileResult {
  dialectDisplayText: string;
  ttsText: string;
  appliedRulesCount: number;
}

export interface NDialectLexicalHit {
  from: string;
  to: string;
}

export interface NDialectInspectionResult extends NDialectCompileResult {
  dialectId: NDialectId;
  label: string;
  lexicalHits: NDialectLexicalHit[];
  sampleLexicalPairs: NDialectLexicalHit[];
  phoneticRuleSummary: string;
}

function preserveCase(orig: string, next: string): string {
  if (!orig || !next) return next;
  const isCap = orig[0] === orig[0].toUpperCase() && orig[0] !== orig[0].toLowerCase();
  return isCap ? next[0].toUpperCase() + next.slice(1) : next;
}

function applyLexicalMap(
  text: string,
  map: Record<string, string>
): { out: string; hits: number; lexicalHits: NDialectLexicalHit[] } {
  let hits = 0;
  const lexicalHits: NDialectLexicalHit[] = [];
  const seen = new Set<string>();
  const out = text.replace(/[\p{L}]+/gu, (word) => {
    const low = word.toLowerCase();
    if (low in map) {
      hits++;
      const mapped = preserveCase(word, map[low]);
      const pairKey = `${low}=>${map[low].toLowerCase()}`;
      if (!seen.has(pairKey)) {
        seen.add(pairKey);
        lexicalHits.push({ from: word, to: mapped });
      }
      return mapped;
    }
    return word;
  });
  return { out, hits, lexicalHits };
}

function compileN38Limburg(text: string): { result: NDialectCompileResult; lexicalHits: NDialectLexicalHit[] } {
  const compiled = compileN38LimburgInteractive(text, DEFAULT_LIMBURG_FLAGS);
  return {
    result: {
      dialectDisplayText: compiled.dialectText,
      ttsText: compiled.ttsText,
      appliedRulesCount: compiled.appliedCount,
    },
    lexicalHits: compiled.chips
      .filter((c) => c.changed)
      .map((c) => ({ from: c.original, to: c.compiled })),
  };
}

function compileN39NorthHolland(text: string): { result: NDialectCompileResult; lexicalHits: NDialectLexicalHit[] } {
  const compiled = compileN39NorthHollandInteractive(text, DEFAULT_NORTH_HOLLAND_FLAGS);
  return {
    result: {
      dialectDisplayText: compiled.dialectText,
      ttsText: compiled.ttsText,
      appliedRulesCount: compiled.appliedCount,
    },
    lexicalHits: compiled.chips
      .filter((c) => c.changed)
      .map((c) => ({ from: c.original, to: c.compiled })),
  };
}

function compileN40Dalarna(text: string): { result: NDialectCompileResult; lexicalHits: NDialectLexicalHit[] } {
  const lex = applyLexicalMap(text, nRules.dialects.n40_sv_dalarna.lexicalMap);
  let out = lex.out;
  let hits = lex.hits;
  out = out.replace(/(\p{L}{3,})ar\b/giu, (_m, stem) => {
    hits++;
    return `${stem}er`;
  });
  return {
    result: { dialectDisplayText: out, ttsText: out, appliedRulesCount: hits },
    lexicalHits: lex.lexicalHits,
  };
}

function compileN41NordNorsk(text: string): { result: NDialectCompileResult; lexicalHits: NDialectLexicalHit[] } {
  const lex = applyLexicalMap(text, nRules.dialects.n41_no_nord.lexicalMap);
  let out = lex.out;
  let hits = lex.hits;
  out = out.replace(/\bhv/gi, (m) => {
    hits++;
    return m[0] === 'H' ? 'K' : 'k';
  });
  return {
    result: { dialectDisplayText: out, ttsText: out, appliedRulesCount: hits },
    lexicalHits: lex.lexicalHits,
  };
}

function compileN42Savo(text: string): { result: NDialectCompileResult; lexicalHits: NDialectLexicalHit[] } {
  const lex = applyLexicalMap(text, nRules.dialects.n42_fi_savo.lexicalMap);
  let out = lex.out;
  let hits = lex.hits;
  out = out
    .replace(/aa/g, () => {
      hits++;
      return 'oa';
    })
    .replace(/ää/g, () => {
      hits++;
      return 'eä';
    })
    .replace(/uo/g, () => {
      hits++;
      return 'ua';
    })
    .replace(/yö/g, () => {
      hits++;
      return 'yä';
    })
    .replace(/([aou])lk/g, (_m, v) => {
      hits++;
      return `${v}l${v}k`;
    })
    .replace(/([äöy])lm/g, (_m, v) => {
      hits++;
      return `${v}l${v}m`;
    });
  return {
    result: { dialectDisplayText: out, ttsText: out, appliedRulesCount: hits },
    lexicalHits: lex.lexicalHits,
  };
}

function compileN43Pomor(text: string): { result: NDialectCompileResult; lexicalHits: NDialectLexicalHit[] } {
  const lex = applyLexicalMap(text, nRules.dialects.n43_ru_pomor.lexicalMap);
  let out = lex.out;
  let hits = lex.hits;
  // JS \b is ASCII-only; use Unicode Cyrillic negative lookbehind so word-initial ч([аоуэие]) triggers accurately
  out = out.replace(/(?<![А-Яа-яЁё])ч([аоуэие])/gi, (m, v) => {
    hits++;
    return (m[0] === 'Ч' ? 'Ц' : 'ц') + v;
  });
  return {
    result: { dialectDisplayText: out, ttsText: out.replace(/,\s*/g, '. '), appliedRulesCount: hits },
    lexicalHits: lex.lexicalHits,
  };
}

function compileN44Estonian(text: string): { result: NDialectCompileResult; lexicalHits: NDialectLexicalHit[] } {
  const clean = text.replace(/\s+/g, ' ').trim();
  return {
    result: { dialectDisplayText: clean, ttsText: clean.replace(/,\s*/g, ', '), appliedRulesCount: 1 },
    lexicalHits: [],
  };
}

function compileN45Valais(text: string): { result: NDialectCompileResult; lexicalHits: NDialectLexicalHit[] } {
  const lex = applyLexicalMap(text, nRules.dialects.n45_ch_valais.lexicalMap);
  let out = lex.out;
  let hits = lex.hits;
  out = out
    .replace(/st/gi, (m) => {
      hits++;
      return m[0] === 'S' ? 'Scht' : 'scht';
    })
    .replace(/sp/gi, (m) => {
      hits++;
      return m[0] === 'S' ? 'Schp' : 'schp';
    })
    .replace(/\bk([aeiouäöü])/gi, (m, v) => {
      hits++;
      return (m[0] === 'K' ? 'Ch' : 'ch') + v;
    });
  return {
    result: { dialectDisplayText: out, ttsText: out, appliedRulesCount: hits },
    lexicalHits: lex.lexicalHits,
  };
}

function compileClassicalSanctuary(
  text: string,
  id: NDialectId
): { result: NDialectCompileResult; lexicalHits: NDialectLexicalHit[] } {
  const clean = text.replace(/\s+/g, ' ').trim();
  const ttsText =
    id === 'n46_el_koine' || id === 'n47_he_biblical' || id === 'n49_lt_crown'
      ? clean.replace(/;\s*/g, '. ').replace(/,\s*/g, ', ')
      : clean;
  return {
    result: { dialectDisplayText: clean, ttsText, appliedRulesCount: 1 },
    lexicalHits: [],
  };
}

const PHONETIC_RULE_SUMMARIES: Record<NDialectId, string> = {
  n37_nl_std: '네덜란드 표준 정서법·문어체 기준(NL-STD · 1.00x).',
  n38_nl_limburg: '림뷔르흐 방언 (nl-BE 0.94x): st/sp/sm/sl→sj 구개음화, ich/broed/bekkerie 어휘, 고지대 모음(aa→ao/è), 어말 -en 탈락.',
  n39_nl_nholland: '북홀란드 방언 (nl-NL 0.96x): v→f/z→s 무성화, sch→sk 경음화, aa→èè 전설화, 삽입모음(warreme) & -en 탈락.',
  n40_sv_dalarna: '스웨덴 달라르나 방언: 고대 노르드 이중모음(ei/au/ai) 보존, 어미 -ar → -er 변화.',
  n41_no_nord: '북부 노르웨이(트롬쇠·보되): 어두 hv- → k-, 구개음화(lj/nj), 저피치(preservesPitch=false) 0.95x.',
  n42_fi_savo: '핀란드 사보 방언: 장모음 이중모음화(aa→oa, ää→eä, uo→ua, yö→yä) 및 모음 삽입(Svarabhakti).',
  n43_ru_pomor: '러시아 북부 포모르: 어두 ч→ц 초카니예(Цоканье), 오카니예 호흡 절단(, → . ), 21개 백해 어휘.',
  n44_et_q3: '에스토니아어 Q1/Q2/Q3 3단계 음장 대비 및 0.98x 또렷한 음절 경계 유지.',
  n45_ch_valais: '스위스 발리스 고지 알레만: st→scht, sp→schp, 어두 k→ch 구개수 마찰음, 고어 어미 -u 보존.',
  n46_el_koine: '코이네 그리스어: 헬레니즘·신약 문헌 호흡(;) 절단 및 0.94x 고전 낭독 템포.',
  n47_he_biblical: '성서 히브리어: RTL 65자 절단, 저피치(preservesPitch=false) 0.94x 장중 낭송.',
  n48_lv_riga_female: '라트비아어 리가 표준: lv-LV-EveritaNeural 여성 전담(♀ 고정), 0.97x 장모음(ā, ē, ī, ū) 보존.',
  n49_lt_crown: '리투아니아어 49왕관 👑: 인도유럽 고어 성조·격어미 보존, 0.96x 85ms 문장 호흡.',
};

export function inspectNBlockDialectTransform(
  nDialectId: NDialectId,
  baseTranslatedText: string
): NDialectInspectionResult {
  const dialectMeta = nRules.dialects[nDialectId];
  const label = dialectMeta?.label || nDialectId;
  const rawMap: Record<string, string> = dialectMeta?.lexicalMap || {};
  const sampleLexicalPairs: NDialectLexicalHit[] = Object.entries(rawMap)
    .slice(0, 8)
    .map(([from, to]) => ({ from, to }));

  const src = (baseTranslatedText || '').trim();
  if (!src) {
    return {
      dialectId: nDialectId,
      label,
      dialectDisplayText: '',
      ttsText: '',
      appliedRulesCount: 0,
      lexicalHits: [],
      sampleLexicalPairs,
      phoneticRuleSummary: PHONETIC_RULE_SUMMARIES[nDialectId] || label,
    };
  }

  let compiled: { result: NDialectCompileResult; lexicalHits: NDialectLexicalHit[] };
  switch (nDialectId) {
    case 'n37_nl_std':
      compiled = { result: { dialectDisplayText: src, ttsText: src, appliedRulesCount: 0 }, lexicalHits: [] };
      break;
    case 'n38_nl_limburg':
      compiled = compileN38Limburg(src);
      break;
    case 'n39_nl_nholland':
      compiled = compileN39NorthHolland(src);
      break;
    case 'n40_sv_dalarna':
      compiled = compileN40Dalarna(src);
      break;
    case 'n41_no_nord':
      compiled = compileN41NordNorsk(src);
      break;
    case 'n42_fi_savo':
      compiled = compileN42Savo(src);
      break;
    case 'n43_ru_pomor':
      compiled = compileN43Pomor(src);
      break;
    case 'n44_et_q3':
      compiled = compileN44Estonian(src);
      break;
    case 'n45_ch_valais':
      compiled = compileN45Valais(src);
      break;
    case 'n46_el_koine':
    case 'n47_he_biblical':
    case 'n48_lv_riga_female':
    case 'n49_lt_crown':
      compiled = compileClassicalSanctuary(src, nDialectId);
      break;
    default:
      compiled = { result: { dialectDisplayText: src, ttsText: src, appliedRulesCount: 0 }, lexicalHits: [] };
      break;
  }

  return {
    dialectId: nDialectId,
    label,
    dialectDisplayText: compiled.result.dialectDisplayText,
    ttsText: compiled.result.ttsText,
    appliedRulesCount: compiled.result.appliedRulesCount,
    lexicalHits: compiled.lexicalHits,
    sampleLexicalPairs,
    phoneticRuleSummary: PHONETIC_RULE_SUMMARIES[nDialectId] || label,
  };
}

export function compileNBlockDialect(
  nDialectId: NDialectId,
  baseTranslatedText: string
): NDialectCompileResult {
  const inspected = inspectNBlockDialectTransform(nDialectId, baseTranslatedText);
  return {
    dialectDisplayText: inspected.dialectDisplayText,
    ttsText: inspected.ttsText,
    appliedRulesCount: inspected.appliedRulesCount,
  };
}
