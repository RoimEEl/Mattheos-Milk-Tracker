import { Milk } from 'lucide-react'
import { useState } from 'react'

interface BabyAvatarProps {
  /** `lg` is used in the header; `md` fits inside the login card. */
  size?: 'md' | 'lg'
}

const BOX_CLASS = {
  md: 'h-12 w-12',
  lg: 'h-14 w-14 sm:h-20 sm:w-20',
}

const ICON_CLASS = {
  md: 'h-7 w-7',
  lg: 'h-9 w-9 sm:h-11 sm:w-11',
}

/** Baby profile picture beside the app heading; falls back to the milk icon when no link is set. */
export function BabyAvatar({ size = 'md' }: BabyAvatarProps) {
  const photoUrl = (import.meta.env.VITE_BABY_PHOTO_URL ?? '').trim()
  const [photoFailed, setPhotoFailed] = useState(false)
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-soft-sage text-forest ${BOX_CLASS[size]}`}
    >
      {photoUrl && !photoFailed ? (
        <img
          src={photoUrl}
          alt="Mattheo"
          referrerPolicy="no-referrer"
          decoding="async"
          className="h-full w-full object-cover"
          onError={() => setPhotoFailed(true)}
        />
      ) : (
        <Milk className={ICON_CLASS[size]} aria-hidden="true" />
      )}
    </span>
  )
}
