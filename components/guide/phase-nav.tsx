'use client'

import { useState, useEffect, useMemo } from 'react'
import { useGuide } from './guide-context'

const BASE = [
  { id: 'phase-0', label: 'Pre-flight' },
  { id: 'phase-1', labelFn: (n: string) => `Drain ${n}` },
  { id: 'phase-2', labelFn: (n: string) => `Upgrade ${n}` },
  { id: 'phase-3', labelFn: (n: string) => `Drain ${n}` },
  { id: 'phase-4', labelFn: (n: string) => `Upgrade ${n}` },
  { id: 'phase-5', label: 'Finalize' },
  { id: 'rollback', label: 'Rollback' },
  { id: 'changes', label: 'Changes' },
  { id: 'sources', label: 'Sources' },
] as const

export function PhaseNav() {
  const { settings: s } = useGuide()
  const [active, setActive] = useState('phase-0')

  const items = useMemo(() => BASE.map((b: any) => ({
    id: b.id as string,
    label: (b.label as string | undefined) ?? (b.labelFn as (n: string) => string)(
      b.id === 'phase-1' || b.id === 'phase-2' ? s.node2 : s.node1
    ),
  })), [s.node1, s.node2])

  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return
    const obs = new IntersectionObserver((entries: IntersectionObserverEntry[]) => {
      const vis = entries.filter((e: IntersectionObserverEntry) => e.isIntersecting)
        .sort((a: IntersectionObserverEntry, b: IntersectionObserverEntry) => a.boundingClientRect.top - b.boundingClientRect.top)
      if (vis.length > 0) setActive(vis[0].target.id)
    }, { rootMargin: '-80px 0px -70% 0px' })
    items.forEach((p: { id: string }) => { const el = document.getElementById(p.id); if (el) obs.observe(el) })
    return () => obs.disconnect()
  }, [items])

  return (
    <nav className="sticky top-0 z-20 bg-background/95 backdrop-blur-sm border-b border-border mb-8 -mx-4 md:-mx-8 px-4 md:px-8">
      <div className="flex gap-1 overflow-x-auto scrollbar-none py-2">
        {items.map((p: { id: string; label: string }) => (
          <a key={p.id} href={`#${p.id}`}
            onClick={(e: React.MouseEvent) => { e.preventDefault(); document.getElementById(p.id)?.scrollIntoView({ behavior: 'smooth' }) }}
            className={`whitespace-nowrap px-3 py-1.5 rounded-md text-sm font-medium transition-colors shrink-0
              ${active === p.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-muted'}`}>
            {p.label}
          </a>
        ))}
      </div>
    </nav>
  )
}
