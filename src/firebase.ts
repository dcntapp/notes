import { initializeApp } from 'firebase/app'
import { getAnalytics, isSupported } from 'firebase/analytics'
import { getFirestore } from 'firebase/firestore/lite'

// These values identify the project and are public by design; access is controlled by firestore.rules.
export const app = initializeApp({
  apiKey: 'AIzaSyASegSPcoM2YTpNDpetceHtLVODjnm8A9o',
  authDomain: 'notely-5b515.firebaseapp.com',
  projectId: 'notely-5b515',
  storageBucket: 'notely-5b515.firebasestorage.app',
  messagingSenderId: '220534573320',
  appId: '1:220534573320:web:fba0d9e7b7e985924c04bd',
  measurementId: 'G-M8VRNXJRZ3',
})

export const db = getFirestore(app)

// Analytics needs a web origin, so it is skipped in the desktop app (file://).
if (import.meta.env.PROD && location.protocol.startsWith('http')) {
  isSupported()
    .then((supported) => {
      if (supported) getAnalytics(app)
    })
    .catch(() => {})
}
