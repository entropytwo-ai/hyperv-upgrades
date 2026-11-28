'use client'

import { useGuide, type Settings } from './guide-context'

function F({ label, field, mono }: { label: string; field: keyof Settings; mono?: boolean }) {
  const { settings, errors, update, hydrated } = useGuide()
  const err = field === 'node1' || field === 'node2' || field === 'cluster' || field === 'syncAlias' || field === 'backupPath' || field === 'cutoffDate'
    ? (errors as any)[field] as string | null : null
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</label>
      <input type="text" value={hydrated ? settings[field] : ''}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => update(field, e.target.value)}
        className={`w-full px-3 py-2 rounded-md border text-sm transition-colors bg-card
          ${mono ? 'font-mono' : ''}
          ${err ? 'border-red-400 focus:ring-red-500' : 'border-border focus:ring-primary'}
          focus:outline-none focus:ring-2 focus:ring-offset-1`} />
      {err && <span className="text-xs text-red-600">{err}</span>}
    </div>
  )
}

export function SettingsPanel() {
  const { errors, placeholderWarnings, resetAll, hydrated } = useGuide()
  if (!hydrated) return <div className="bg-card rounded-xl border border-border p-6 mb-8 h-40 animate-pulse" />
  return (
    <div id="settings" className="bg-card rounded-xl border border-border p-5 md:p-6 mb-8" style={{ boxShadow: 'var(--shadow-sm)' }}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-bold text-lg">Environment Settings</h3>
        <button onClick={resetAll}
          className="text-xs px-3 py-1.5 rounded-md bg-muted text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors font-medium">
          Reset to defaults
        </button>
      </div>
      {placeholderWarnings.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4">
          {placeholderWarnings.map((w: string, i: number) => <p key={i} className="text-xs text-amber-800 flex items-start gap-2"><span>⚠️</span><span>{w}</span></p>)}
        </div>
      )}
      {errors.nodesDiffer && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
          <p className="text-xs text-red-800">⛔ {errors.nodesDiffer}</p>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <F label="Node 1 hostname" field="node1" mono />
        <F label="Node 2 hostname" field="node2" mono />
        <F label="Cluster name" field="cluster" mono />
        <F label="Sync interface alias" field="syncAlias" mono />
        <F label="Backup path" field="backupPath" mono />
        <F label="Cleanup cutoff date" field="cutoffDate" mono />
      </div>
    </div>
  )
}
