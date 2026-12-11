import {
  IconArrowBackUp, IconDeviceFloppy, IconDownload, IconRefresh, IconEye, IconFileExport, IconFileImport, IconLifebuoy, IconLock, IconShieldCheck, IconUsb,
} from '@tabler/icons-react'
import { useCallback, useEffect, useState } from 'react'
import { useApp } from '../App'
import { Button, Confirm, Heading, Row, Switch } from '../components/ui'
import { api, inTauri, type UpdateInfo } from '../lib/backend'
import { when } from '../lib/format'
import { translateReason, useT, type LangPref } from '../lib/i18n'
import { applyTheme, loadTheme, type Theme } from '../lib/theme'
import type { Backup, Settings } from '../lib/types'
import { useLoad } from '../lib/useLoad'
import { Specialist } from './Specialist'

/** Buscar actualizaciones a mano (tambien desde la bandeja) y "Actualizar ahora". */
function UpdateRow() {
  const { notify, updateRequest } = useApp()
  const { t } = useT()
  const [state, setState] = useState<'idle' | 'checking' | 'installing'>('idle')
  const [info, setInfo] = useState<UpdateInfo | null>(null)
  const [error, setError] = useState(false)
  const check = useCallback(async () => {
    setState('checking'); setError(false)
    try { setInfo(await api.updateCheck()) } catch (e) { console.error(e); setError(true) }
    setState('idle')
  }, [])
  useEffect(() => { if (updateRequest) check() }, [updateRequest, check])
  async function install() {
    setState('installing')
    try { if (!(await api.updateInstall())) notify(t('upd.latest', { v: info?.current ?? '' })) } catch (e) { console.error(e); setError(true) }
    setState('idle')
  }
  const hint = error ? t('upd.offline') : !info ? undefined : info.version ? t('upd.found', { v: info.version }) : t('upd.latest', { v: info.current })
  return (
    <Row title={t('upd.check')} hint={hint}>
      {info?.version
        ? <Button primary icon={IconDownload} disabled={state !== 'idle'} onClick={install}>{t(state === 'installing' ? 'upd.installing' : 'upd.install')}</Button>
        : <Button tone="purple" icon={IconRefresh} disabled={state !== 'idle'} onClick={check}>{t(state === 'checking' ? 'upd.checking' : 'upd.check')}</Button>}
    </Row>
  )
}

export function SettingsScreen() {
  const { notify, fail, refresh } = useApp()
  const { t, lang, pref, setPref } = useT()
  const [loaded] = useLoad(api.settings)
  const [status] = useLoad(api.status)
  const [backups, reloadBackups] = useLoad(api.backups)
  const [s, setS] = useState<Settings | null>(null)
  const [restore, setRestore] = useState<Backup | null>(null)
  const [theme, setTheme] = useState<Theme>(loadTheme)
  const [spec, setSpec] = useState(!inTauri && location.search.includes('especialistas'))
  const [pause, setPause] = useState('')
  useEffect(() => { if (loaded) setS(loaded) }, [loaded])
  useEffect(() => { setPause(status?.updatesPausedUntil ?? '') }, [status?.updatesPausedUntil])

  const save = (patch: Partial<Settings>) => {
    if (!s) return
    const next = { ...s, ...patch }
    setS(next)
    api.saveSettings(next).catch(fail)
  }
  const done = (msg: string) => () => { notify(msg); reloadBackups(); refresh() }

  return (
    <>
      <Heading title={t('set.title')} sub={t('set.sub')} />
      <div className="card">
        <Row title={t('set.autoFix')}>
          <Switch label={t('set.autoFix')} tone="green" checked={s?.autoFix ?? false} onChange={v => save({ autoFix: v })} />
        </Row>
        <Row title={t('set.notify')}>
          <Switch label={t('set.notify')} tone="cyan" checked={s?.notify ?? false} onChange={v => save({ notify: v })} />
        </Row>
        <Row title={t('set.pause')} hint={pause ? undefined : t('set.pauseNone')}>
          <input type="date" lang={lang} className="field w-[140px]" style={{ color: 'var(--orange)' }} value={pause}
            min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)}
            onChange={e => {
              setPause(e.target.value)
              api.pauseUpdates(e.target.value || null)
                .then(() => notify(t(e.target.value ? 'set.paused' : 'set.resumed'))).catch(fail)
            }} />
        </Row>
        <Row title={t('set.autoUpdate')} hint={t('set.autoUpdateHint')}>
          <Switch label={t('set.autoUpdate')} tone="purple" checked={s?.autoUpdateApp ?? false} onChange={v => save({ autoUpdateApp: v })} />
        </Row>
        <UpdateRow />
        <Row title={t('set.startup')} hint={t('set.startupHint')}>
          <Switch label={t('set.startup')} tone="pink" checked={s?.startWithWindows ?? false} onChange={v => save({ startWithWindows: v })} />
        </Row>
        <Row title={t('set.language')}>
          <select className="field" value={pref} aria-label={t('set.language')}
            onChange={e => setPref(e.target.value as LangPref)}>
            <option value="auto">{t('lang.auto')}</option>
            <option value="es">{t('lang.es')}</option>
            <option value="en">{t('lang.en')}</option>
          </select>
        </Row>
        <Row title={t('set.theme')}>
          <select className="field" value={theme} aria-label={t('set.theme')}
            onChange={e => { const v = e.target.value as Theme; applyTheme(v); setTheme(v) }}>
            <option value="system">{t('theme.system')}</option>
            <option value="neon">{t('theme.neon')}</option>
          </select>
        </Row>
        <Row title={t('set.help')} hint={t('set.helpSub')}>
          <Button tone="purple" icon={IconLifebuoy} onClick={() => api.supportReport().then(p => p && notify(t('report.saved', { path: p }))).catch(fail)}>
            {t('set.helpBtn')}
          </Button>
        </Row>
      </div>

      <h3 className="mb-0.5 mt-4 text-[13px] font-semibold">{t('bk.title')}</h3>
      <p className="muted mb-3">{t('bk.sub')}</p>
      <div className="card">
        {backups?.length === 0 && <div className="row muted">{t('bk.none')}</div>}
        {backups?.slice(0, 5).map(b => (
          <Row key={b.id} icon={IconShieldCheck} iconTone="pink" title={<span className="font-semibold">{when(b.date, lang)}</span>} hint={translateReason(lang, b.reasonKey, b.reasonParams, b.reason)}>
            <Button tone="cyan" icon={IconArrowBackUp} onClick={() => setRestore(b)}>{t('bk.restore')}</Button>
          </Row>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button tone="pink" icon={IconDeviceFloppy} onClick={() => api.createBackup(t('bk.manual')).then(done(t('bk.saved'))).catch(fail)}>{t('bk.save')}</Button>
        <Button tone="yellow" icon={IconUsb} onClick={() => api.backupToFolder(t('file.folder')).then(p => p && done(t('bk.savedIn', { path: p }))()).catch(fail)}>{t('bk.usb')}</Button>
        <Button tone="cyan" icon={IconFileExport} onClick={() => api.exportConfig(t('file.filter')).then(p => p && done(t('bk.exported', { path: p }))()).catch(fail)}>{t('bk.export')}</Button>
        <Button tone="green" icon={IconFileImport} onClick={() => api.importConfig(t('file.filter')).then(missing => missing && done(missing.length
          ? t('bk.importedMissing', { list: missing.join(', ') })
          : t('bk.imported'))()).catch(fail)}>{t('bk.import')}</Button>
      </div>

      <div className="mt-4 rounded-xl border border-dashed border-line px-3.5 py-3">
        {spec ? <Specialist onHide={() => setSpec(false)} /> : (
          <div className="flex items-center justify-between">
            <span className="muted flex items-center gap-1.5"><IconLock size={14} />{t('spec.locked')}</span>
            <Button icon={IconEye} onClick={() => setSpec(true)}>{t('show')}</Button>
          </div>
        )}
      </div>

      <Confirm open={restore !== null} onOpenChange={o => !o && setRestore(null)}
        title={t('bk.confirmTitle')} action={t('bk.confirmAction')}
        text={t('bk.confirmText', { when: restore ? when(restore.date, lang).toLowerCase() : '' })}
        onConfirm={() => restore && api.restoreBackup(restore.id).then(done(t('bk.restored'))).catch(fail)} />
    </>
  )
}
