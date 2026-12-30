// Hints stay on this device. Storing them in Firestore would mean making them
// readable before sign-in, which would show anyone's hint to everyone.
const storageKey = (email: string) => `notely:password-hint:${email.trim().toLowerCase()}`

export function savePasswordHint(email: string, hint: string) {
  if (hint) localStorage.setItem(storageKey(email), hint)
  else localStorage.removeItem(storageKey(email))
}

export function getPasswordHint(email: string): string | null {
  return localStorage.getItem(storageKey(email))
}
