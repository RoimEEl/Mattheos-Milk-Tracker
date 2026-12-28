import type { ReactNode } from 'react'

interface SectionCardProps {
  title: string
  children: ReactNode
}

/** Rounded page section container with a heading. */
export function SectionCard({ title, children }: SectionCardProps) {
  return (
    <section className="rounded-2xl border border-sage/25 bg-card p-4 shadow-sm sm:p-6">
      <h2 className="mb-4 text-lg font-bold">{title}</h2>
      {children}
    </section>
  )
}
