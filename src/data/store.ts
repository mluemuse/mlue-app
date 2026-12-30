/** Saves the practice log on the device (SQLite key-value store, TD-002). Nothing leaves the phone. */
import { SQLiteStorage } from 'expo-sqlite/kv-store';
import { ChallengeRecord, emptyLog, PracticeLog, withChallenge } from './log';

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

/**
 * Add one challenge to what is stored now (read → add → write), so a failed earlier read
 * can never overwrite history. An unreadable value is kept aside under a backup key first.
 */
export async function appendChallenge(record: ChallengeRecord): Promise<PracticeLog> {
  const raw = await storage.getItemAsync(KEY);
  let current = parse(raw);
  if (current == null) {
    await storage.setItemAsync(`${KEY}.unreadable-${Date.now()}`, raw ?? '');
    current = emptyLog();
  }
  const next = withChallenge(current, record);
  await storage.setItemAsync(KEY, JSON.stringify(next));
  return next;
}
