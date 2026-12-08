import { initializeApp, getApps } from 'firebase/app'
import { getDatabase, Database } from 'firebase/database'

export const FIREBASE_CONFIG = {
  projectId: 'cozy-couple-farm',
  databaseURL:
    'https://cozy-couple-farm-default-rtdb.asia-southeast1.firebasedatabase.app',
}

let cachedDb: Database | null = null

export function getFirebaseDatabase(): Database {
  if (!cachedDb) {
    const app = getApps().length ? getApps()[0] : initializeApp(FIREBASE_CONFIG)
    cachedDb = getDatabase(app)
  }
  return cachedDb
}
