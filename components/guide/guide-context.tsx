'use client'

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react'
import {
  validateHostname,
  validateClusterName,
  validateNodesDiffer,
  validateAlias,
  validatePath,
  validateDate,
} from '@/lib/validation'

export interface Settings {
  node1: string
  node2: string
  cluster: string
  syncAlias: string
  backupPath: string
  cutoffDate: string
}

export interface VErrors {
  node1: string | null
  node2: string | null
  nodesDiffer: string | null
  cluster: string | null
  syncAlias: string | null
  backupPath: string | null
  cutoffDate: string | null
}

interface Ctx {
  settings: Settings
  errors: VErrors
  isValid: boolean
  placeholderWarnings: string[]
  update: (k: keyof Settings, v: string) => void
  resetAll: () => void
  cl: Record<string, boolean>
  toggleCl: (id: string) => void
  hydrated: boolean
}

const DEFAULTS: Settings = {
  node1: 'SKY-H1',
  node2: 'SKY-H2',
  cluster: 'Cluster_Name',
  syncAlias: 'SyncNetName',
  backupPath: 'S:\\upgrade backup',
  cutoffDate: '2026-09-30',
}

const SK = 'hvguide-settings'
const CK = 'hvguide-checks'

const G = createContext<Ctx | null>(null)

export function useGuide(): Ctx {
  const c = useContext(G)
  if (!c) throw new Error('useGuide outside GuideProvider')
  return c
}

export function GuideProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>({ ...DEFAULTS })
  const [cl, setCl] = useState<Record<string, boolean>>({})
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(SK)
      if (raw) {
        const p = JSON.parse(raw)
        if (p && typeof p === 'object') {
          setSettings(prev => ({
            ...prev,
            ...Object.fromEntries(
              Object.entries(p as Record<string, unknown>).filter(
                ([k]) => k in DEFAULTS
              )
            ),
          }))
        }
      }
    } catch { /* ignore */ }
    try {
      const raw = localStorage.getItem(CK)
      if (raw) {
        const p = JSON.parse(raw)
        if (p && typeof p === 'object') setCl(p as Record<string, boolean>)
      }
    } catch { /* ignore */ }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try { localStorage.setItem(SK, JSON.stringify(settings)) } catch { /* ignore */ }
  }, [settings, hydrated])

  useEffect(() => {
    if (!hydrated) return
    try { localStorage.setItem(CK, JSON.stringify(cl)) } catch { /* ignore */ }
  }, [cl, hydrated])

  const update = useCallback((k: keyof Settings, v: string) => {
    setSettings(prev => ({ ...prev, [k]: v }))
  }, [])

  const resetAll = useCallback(() => {
    setSettings({ ...DEFAULTS })
    setCl({})
    try { localStorage.removeItem(SK); localStorage.removeItem(CK) } catch { /* ignore */ }
  }, [])

  const toggleCl = useCallback((id: string) => {
    setCl(prev => ({ ...prev, [id]: !prev[id] }))
  }, [])

  const errors = useMemo<VErrors>(() => ({
    node1: validateHostname(settings.node1),
    node2: validateHostname(settings.node2),
    nodesDiffer: validateNodesDiffer(settings.node1, settings.node2),
    cluster: validateClusterName(settings.cluster),
    syncAlias: validateAlias(settings.syncAlias),
    backupPath: validatePath(settings.backupPath),
    cutoffDate: validateDate(settings.cutoffDate),
  }), [settings])

  const isValid = useMemo(() => Object.values(errors).every(e => e === null), [errors])

  const placeholderWarnings = useMemo(() => {
    const w: string[] = []
    if (settings.cluster === 'Cluster_Name') w.push('Cluster name is the default placeholder “Cluster_Name” — replace with your actual cluster name.')
    if (settings.syncAlias === 'SyncNetName') w.push('Sync interface alias is the default placeholder “SyncNetName” — replace with your actual interface alias.')
    return w
  }, [settings])

  const ctx = useMemo<Ctx>(() => ({
    settings, errors, isValid, placeholderWarnings, update, resetAll, cl, toggleCl, hydrated,
  }), [settings, errors, isValid, placeholderWarnings, update, resetAll, cl, toggleCl, hydrated])

  return <G.Provider value={ctx}>{children}</G.Provider>
}
