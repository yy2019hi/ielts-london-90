import type { FSRSRecord, SkillDomain } from '../types/ielts';

export interface DomainMetric {
  domain: SkillDomain;
  label: string;
  shortLabel: string;
  score: number; // 0-100
  band: number; // 5.5 - 8.5
  masteredCount: number;
  cursedCount: number;
}

export interface BandEstimate {
  overallBand: number;
  domains: Record<SkillDomain, DomainMetric>;
}

const DOMAIN_META: Record<SkillDomain, { label: string; shortLabel: string }> = {
  vocab: { label: '词汇精度', shortLabel: '词汇' },
  colloc: { label: '搭配地道度', shortLabel: '搭配' },
  listening: { label: '英澳听辨', shortLabel: '听力' },
  grammar: { label: '长难句掌控', shortLabel: '语法' },
};

function roundHalfBand(value: number): number {
  return Math.round(value * 2) / 2;
}

export function estimateBandFromRecords(
  records: Record<string, FSRSRecord>,
  totals: Record<SkillDomain, number>
): BandEstimate {
  const all = Object.values(records);
  const domains = {} as Record<SkillDomain, DomainMetric>;

  (['vocab', 'colloc', 'listening', 'grammar'] as SkillDomain[]).forEach((domain) => {
    const items = all.filter((r) => r.domain === domain);
    const totalPool = Math.max(totals[domain], 1);
    const masteredCount = items.filter((r) => !r.isCursed && r.reps >= 1).length;
    const cursedCount = items.filter((r) => r.isCursed).length;

    const totalReps = items.reduce((acc, r) => acc + r.reps, 0);
    const totalLapses = items.reduce((acc, r) => acc + r.lapses, 0);
    const accuracy = totalReps > 0 ? Math.max(0, (totalReps - totalLapses) / totalReps) : 0.5;
    const coverage = Math.min(1, masteredCount / Math.min(totalPool, 18));

    // Start baseline at 5.5 (40 pts), climb toward 8.5 (100 pts) with accuracy + coverage
    const rawScore =
      items.length === 0
        ? 42
        : Math.min(100, Math.max(25, Math.round(35 + coverage * 40 + accuracy * 25 - cursedCount * 1.5)));

    const rawBand = 5.0 + (rawScore / 100) * 3.5;
    const band = Math.min(8.5, Math.max(5.5, roundHalfBand(rawBand)));

    domains[domain] = {
      domain,
      label: DOMAIN_META[domain].label,
      shortLabel: DOMAIN_META[domain].shortLabel,
      score: rawScore,
      band,
      masteredCount,
      cursedCount,
    };
  });

  const avg =
    (domains.vocab.band +
      domains.colloc.band +
      domains.listening.band +
      domains.grammar.band) /
    4;

  return {
    overallBand: roundHalfBand(avg),
    domains,
  };
}
