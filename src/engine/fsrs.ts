import { createEmptyCard, fsrs, Rating, State, type Card, type Grade } from 'ts-fsrs';
import type { FSRSRecord, SkillDomain } from '../types/ielts';

const scheduler = fsrs({
  enable_fuzz: true,
  enable_short_term: true,
});

function toTsFsrsCard(record?: FSRSRecord): Card {
  if (!record) {
    return createEmptyCard(new Date());
  }
  return {
    due: new Date(record.due),
    stability: record.stability,
    difficulty: record.difficulty,
    elapsed_days: record.elapsedDays,
    scheduled_days: record.scheduledDays,
    reps: record.reps,
    lapses: record.lapses,
    state: record.state as State,
    last_review: record.lastReview ? new Date(record.lastReview) : undefined,
  };
}

export interface ReviewOutcome {
  record: FSRSRecord;
  justPurified: boolean;
  justCursed: boolean;
}

/**
 * Update FSRS memory schedule + Curse purification state.
 * Wrong answer => Rating.Again + marks card as Red Curse (requires 2 consecutive clean hits to purify).
 * Correct answer => Rating.Good (or Easy if fast/high combo).
 */
export function applyCardReview(
  existing: FSRSRecord | undefined,
  cardId: string,
  domain: SkillDomain,
  correct: boolean,
  fast = false
): ReviewOutcome {
  const now = new Date();
  const baseCard = toTsFsrsCard(existing);
  const grade: Grade = correct ? (fast ? Rating.Easy : Rating.Good) : Rating.Again;
  const scheduled = scheduler.repeat(baseCard, now)[grade].card;

  const wasCursed = existing?.isCursed ?? false;
  let isCursed = wasCursed;
  let cleanseStreak = existing?.cleanseStreak ?? 0;
  let justPurified = false;
  let justCursed = false;

  if (!correct) {
    isCursed = true;
    cleanseStreak = 0;
    if (!wasCursed) justCursed = true;
  } else if (wasCursed) {
    cleanseStreak += 1;
    if (cleanseStreak >= 2) {
      isCursed = false;
      cleanseStreak = 0;
      justPurified = true;
    }
  }

  const record: FSRSRecord = {
    cardId,
    domain,
    due: scheduled.due.toISOString(),
    stability: scheduled.stability,
    difficulty: scheduled.difficulty,
    elapsedDays: scheduled.elapsed_days,
    scheduledDays: scheduled.scheduled_days,
    reps: scheduled.reps,
    lapses: scheduled.lapses,
    state: Number(scheduled.state),
    lastReview: scheduled.last_review ? scheduled.last_review.toISOString() : now.toISOString(),
    isCursed,
    cleanseStreak,
  };

  return { record, justPurified, justCursed };
}

export function isRecordDue(record: FSRSRecord, now = new Date()): boolean {
  return new Date(record.due).getTime() <= now.getTime();
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Smart FSRS deck builder:
 * 1) Active Cursed cards first
 * 2) Due review cards next
 * 3) Unseen new cards
 * 4) Remaining cards to fill target round length
 */
export function pickSmartDeck<T extends { id: string }>(
  pool: T[],
  records: Record<string, FSRSRecord>,
  count: number
): T[] {
  const now = new Date();
  const cursed: T[] = [];
  const due: T[] = [];
  const unseen: T[] = [];
  const rest: T[] = [];

  for (const item of pool) {
    const rec = records[item.id];
    if (!rec) {
      unseen.push(item);
    } else if (rec.isCursed) {
      cursed.push(item);
    } else if (isRecordDue(rec, now)) {
      due.push(item);
    } else {
      rest.push(item);
    }
  }

  const combined = [
    ...shuffleArray(cursed),
    ...shuffleArray(due),
    ...shuffleArray(unseen),
    ...shuffleArray(rest),
  ];

  return combined.slice(0, Math.min(count, combined.length));
}
