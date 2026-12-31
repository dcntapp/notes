import { FirebaseError } from 'firebase/app'

// An error whose message is written for the person using the app.
export class UserError extends Error {}

export function errorMessage(error: unknown): string {
  if (error instanceof UserError) return error.message
  switch (error instanceof FirebaseError ? error.code : '') {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Wrong email or password.'
    case 'auth/invalid-email':
      return 'Enter a valid email address.'
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Sign in instead.'
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return 'Choose a stronger password.'
    case 'auth/user-disabled':
      return 'This account has been disabled.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a few minutes and try again.'
    case 'auth/network-request-failed':
    case 'unavailable':
      return 'Could not connect. Check your internet connection and try again.'
    case 'permission-denied':
      return 'This account is not allowed to do that.'
    default:
      return 'Something went wrong. Please try again.'
  }
}
