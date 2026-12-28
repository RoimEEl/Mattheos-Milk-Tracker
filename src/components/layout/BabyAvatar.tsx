import { Milk } from 'lucide-react'

/** Baby profile picture beside the app heading; falls back to the milk icon when no link is set. */
export function BabyAvatar() {
  const photoUrl = (import.meta.env.VITE_BABY_PHOTO_URL ?? '').trim()
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-soft-sage text-forest">
      {photoUrl ? (
        <img src={photoUrl} alt="Mattheo" className="h-full w-full object-cover" />
      ) : (
        <Milk className="h-6 w-6" aria-hidden="true" />
      )}
    </span>
  )
}
