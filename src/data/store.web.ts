/** Browser preview: the practice log lives in localStorage. */
import { ChallengeRecord, emptyLog, PracticeLog, withChallenge } from './log';

const KEY = 'mlue.practice-log.v1';

const parse = (raw: string | null): PracticeLog | null => {
  if (!raw) return emptyLog();
  try {
    const parsed = JSON.parse(raw) as PracticeLog;
    return parsed?.version === 1 && parsed.days ? parsed : null;
  } catch {
    return null;
  }
};

export async function loadLog(): Promise<PracticeLog | null> {
  try {
    return parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export async function appendChallenge(record: ChallengeRecord): Promise<PracticeLog> {
  const raw = localStorage.getItem(KEY);
  let current = parse(raw);
  if (current == null) {
    localStorage.setItem(`${KEY}.unreadable-${Date.now()}`, raw ?? '');
    current = emptyLog();
  }
  const next = withChallenge(current, record);
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}
