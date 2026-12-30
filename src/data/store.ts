/** Saves the practice log on the device (SQLite key-value store, TD-002). Nothing leaves the phone. */
import { SQLiteStorage } from 'expo-sqlite/kv-store';
import { ChallengeRecord, emptyLog, PracticeLog, withChallenge, withPracticeSeconds } from './log';
import { defaultProfile, Profile } from './profile';

const storage = new SQLiteStorage('mlue.db');
const KEY = 'practice-log.v1';

const parse = (raw: string | null): PracticeLog | null => {
  if (!raw) return emptyLog();
  try {
    const parsed = JSON.parse(raw) as PracticeLog;
    return parsed?.version === 1 && parsed.days ? parsed : null;
  } catch {
    return null;
  }
};

/** The stored log; an empty log if nothing is stored yet; null if it could not be read. */
export async function loadLog(): Promise<PracticeLog | null> {
  try {
    return parse(await storage.getItemAsync(KEY));
  } catch {
    return null;
  }
}

/** Read → change → write against what is stored now; unreadable data is kept aside, never overwritten. */
async function updateLog(change: (log: PracticeLog) => PracticeLog): Promise<PracticeLog> {
  const raw = await storage.getItemAsync(KEY);
  let current = parse(raw);
  if (current == null) {
    await storage.setItemAsync(`${KEY}.unreadable-${Date.now()}`, raw ?? '');
    current = emptyLog();
  }
  const next = change(current);
  await storage.setItemAsync(KEY, JSON.stringify(next));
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
    const raw = await storage.getItemAsync(PROFILE_KEY);
    return raw ? { ...defaultProfile(), ...(JSON.parse(raw) as Partial<Profile>) } : defaultProfile();
  } catch {
    return defaultProfile();
  }
}
export async function saveProfile(profile: Profile): Promise<void> {
  await storage.setItemAsync(PROFILE_KEY, JSON.stringify(profile));
}
