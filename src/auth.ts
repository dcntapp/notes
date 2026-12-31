import { browserLocalPersistence, indexedDBLocalPersistence, initializeAuth } from 'firebase/auth'
import { app } from './firebase'

// Email and password only: popup sign-in does not work from file:// in the desktop app.
export const auth = initializeAuth(app, {
  // Keeps users signed in through local storage until they sign out. IndexedDB is listed
  // second so sessions saved there by earlier versions are moved over.
  persistence: [browserLocalPersistence, indexedDBLocalPersistence],
})
