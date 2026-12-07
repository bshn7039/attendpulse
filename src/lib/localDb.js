import { openDB } from 'idb';

const DB_NAME = 'attendpulse-db';
const DB_VERSION = 1;
const STORE_NAME = 'userStates';

async function getDb() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    },
  });
}

export async function readLocalState(uid = 'guest') {
  try {
    const db = await getDb();
    return (await db.get(STORE_NAME, uid)) || null;
  } catch {
    return null;
  }
}

export async function writeLocalState(uid = 'guest', state) {
  try {
    const db = await getDb();
    await db.put(STORE_NAME, state, uid);
  } catch {
    // Ignore IndexedDB quota/incognito errors cleanly
  }
}

export async function clearLocalState(uid = 'guest') {
  try {
    const db = await getDb();
    await db.delete(STORE_NAME, uid);
  } catch {
    // Ignore
  }
}
