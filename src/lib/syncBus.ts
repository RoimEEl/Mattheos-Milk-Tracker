type Listener = () => void

const listeners = new Set<Listener>()

/** Notify sync listeners that local records changed. */
export function emitLocalChange(): void {
  for (const listener of listeners) listener()
}

/** Subscribe to local record mutations; returns an unsubscribe function. */
export function onLocalChange(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
