/** Browser preview: the practice log lives in localStorage. */
import { ChallengeRecord, emptyLog, PracticeLog, withChallenge, withPracticeSeconds } from './log';
import { defaultProfile, Profile } from './profile';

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

/** Read → change → write against what is stored now; unreadable data is kept aside, never overwritten. */
async function updateLog(change: (log: PracticeLog) => PracticeLog): Promise<PracticeLog> {
  const raw = localStorage.getItem(KEY);
  let current = parse(raw);
  if (current == null) {
    localStorage.setItem(`${KEY}.unreadable-${Date.now()}`, raw ?? '');
    current = emptyLog();
  }
  const next = change(current);
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

let queue: Promise<unknown> = Promise.resolve();
/** Writes run one after another so two saves can never interleave. */
const serial = <T,>(job: () => Promise<T>): Promise<T> => {
  const run = queue.then(job, job);
  queue = run.catch(() => undefined);
  return run;
};

export const appendChallenge = (record: ChallengeRecord) => serial(() => updateLog((l) => withChallenge(l, record)));
export const addPracticeSeconds = (date: string, seconds: number) => serial(() => updateLog((l) => withPracticeSeconds(l, date, seconds)));

const PROFILE_KEY = `${KEY}.profile`;
export async function loadProfile(): Promise<Profile> {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? { ...defaultProfile(), ...(JSON.parse(raw) as Partial<Profile>) } : defaultProfile();
  } catch {
    return defaultProfile();
  }
}
export async function saveProfile(profile: Profile): Promise<void> {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}
