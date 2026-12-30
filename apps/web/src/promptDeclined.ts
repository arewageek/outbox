const declinedKey = 'outbox-remember-declined'

/** Whether "Not now" was the answer to the remember prompt this session. */
export function isPromptDeclined(session: string): boolean {
  return localStorage.getItem(declinedKey) === session
}

/** Keeps the remember prompt away for the rest of this session. */
export function declinePrompt(session: string) {
  localStorage.setItem(declinedKey, session)
}
