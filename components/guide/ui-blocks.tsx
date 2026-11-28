'use client'

import { useState, useCallback, type ReactNode } from 'react'
import { copyToClipboard } from '@/lib/validation'

/* ── Badges ── */
const BADGES: Record<string, { label: string; cls: string }> = {
  readonly: { label: 'Inspection (read-only)', cls: 'bg-blue-100 text-blue-800' },
  action: { label: 'Action', cls: 'bg-emerald-100 text-emerald-800' },
  conditional: { label: 'Conditional — operator review', cls: 'bg-amber-100 text-amber-800' },
  envdep: { label: 'Environment-dependent', cls: 'bg-purple-100 text-purple-800' },
  donotrun: { label: 'Do NOT run', cls: 'bg-red-100 text-red-800 font-semibold' },
}

export function StepBadge({ type }: { type: string }) {
  const b = BADGES[type] ?? BADGES.readonly
  return <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${b.cls}`}>{b.label}</span>
}

/* ── Copy button ── */
export function CopyBtn({ text, label, disabled, small }: {
  text: string; label?: string; disabled?: boolean; small?: boolean
}) {
  const [copied, setCopied] = useState(false)
  const go = useCallback(async () => {
    if (disabled) return
    const ok = await copyToClipboard(text)
    if (ok) { setCopied(true); setTimeout(() => setCopied(false), 2000) }
  }, [text, disabled])
  return (
    <button onClick={go} disabled={disabled}
      className={`inline-flex items-center gap-1 rounded font-medium transition-colors
        ${small ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-sm'}
        ${disabled ? 'bg-muted text-muted-foreground cursor-not-allowed opacity-50'
          : copied ? 'bg-emerald-100 text-emerald-800'
          : 'bg-primary/10 text-primary hover:bg-primary/20'}`}
      title={disabled ? 'Fix validation errors to enable' : 'Copy to clipboard'}>
      {copied ? (
        <><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/></svg>Copied</>
      ) : (
        <><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/></svg>{label ?? 'Copy'}</>
      )}
    </button>
  )
}

/* ── Command block ── */
export function Cmd({ badge, title, valid = true, cmd, children, note }: {
  badge: string; title: string; valid?: boolean; cmd?: string; children?: ReactNode; note?: string
}) {
  const canCopy = badge !== 'donotrun' && valid && !!cmd
  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-center gap-2 mb-1.5">
        <h4 className="font-semibold text-foreground text-[0.95rem]">{title}</h4>
        <StepBadge type={badge} />
      </div>
      {children && <div className="text-sm text-muted-foreground mb-2.5 leading-relaxed [&_a]:text-primary [&_a]:underline [&_strong]:text-foreground">{children}</div>}
      {cmd && (
        <div className="relative group">
          {valid ? (
            <pre data-copyable={canCopy ? 'true' : 'false'}
              className="bg-slate-900 text-slate-100 rounded-lg p-4 text-[0.82rem] font-mono leading-relaxed overflow-x-auto"
              style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{cmd}</pre>
          ) : (
            <div className="bg-muted rounded-lg p-4 text-sm text-muted-foreground italic">Fix validation errors above to see this command.</div>
          )}
          {canCopy && <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"><CopyBtn text={cmd} small /></div>}
        </div>
      )}
      {note && <p className="mt-1.5 text-xs text-muted-foreground italic">{note}</p>}
    </div>
  )
}

/* ── Info box ── */
const IV: Record<string, { icon: string; cls: string }> = {
  info: { icon: 'ℹ️', cls: 'bg-blue-50 border-blue-200 text-blue-900' },
  warning: { icon: '⚠️', cls: 'bg-amber-50 border-amber-200 text-amber-900' },
  danger: { icon: '⛔', cls: 'bg-red-50 border-red-200 text-red-900' },
  success: { icon: '✅', cls: 'bg-emerald-50 border-emerald-200 text-emerald-900' },
}
export function InfoBox({ type, children }: { type: string; children: ReactNode }) {
  const v = IV[type] ?? IV.info
  return <div className={`rounded-lg border p-4 mb-6 text-sm leading-relaxed ${v.cls}`}><span className="mr-2">{v.icon}</span>{children}</div>
}

/* ── Gate checkbox ── */
export function Gate({ id, label, checked, onChange }: {
  id: string; label: string; checked: boolean; onChange: () => void
}) {
  return (
    <div className={`rounded-lg border-2 p-4 mb-6 transition-colors ${checked ? 'border-emerald-500 bg-emerald-50' : 'border-amber-400 bg-amber-50'}`}>
      <label className="flex items-start gap-3 cursor-pointer">
        <input type="checkbox" checked={checked} onChange={onChange} className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-emerald-600" />
        <span className="text-sm font-medium">
          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium mr-2 ${checked ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
            {checked ? '✅ GO' : '🛑 STOP'}
          </span>
          {label}
        </span>
      </label>
    </div>
  )
}

/* ── Phase section wrapper ── */
export function Phase({ id, num, title, children }: {
  id: string; num: string; title: string; children: ReactNode
}) {
  const copyPhase = useCallback(async () => {
    if (typeof document === 'undefined') return
    const el = document.getElementById(id)
    if (!el) return
    const blocks = el.querySelectorAll('pre[data-copyable="true"]')
    const cmds = Array.from(blocks).map((b: Element) => (b as HTMLElement)?.textContent ?? '').filter(Boolean)
    if (cmds.length) await copyToClipboard(cmds.join('\n\n# ──────────\n\n'))
  }, [id])
  return (
    <section id={id} className="scroll-mt-20 mb-12 pb-8 border-b border-border last:border-b-0">
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <span className="bg-primary text-primary-foreground font-bold px-3 py-1 rounded-md text-sm font-mono shrink-0">{num}</span>
        <h2 className="text-xl md:text-2xl font-display font-bold tracking-tight text-foreground">{title}</h2>
        <button onClick={copyPhase} className="ml-auto text-xs px-2.5 py-1 rounded bg-primary/10 text-primary hover:bg-primary/20 transition-colors font-medium">Copy phase</button>
      </div>
      {children}
    </section>
  )
}
