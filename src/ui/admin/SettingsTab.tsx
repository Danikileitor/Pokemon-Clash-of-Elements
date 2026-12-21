import { useEffect, useMemo, useState } from 'react';
import { useT, useLang } from '@/i18n';
import { applySettings, getSetting, parseSetting, SETTING_DEFS, SETTING_GROUPS, type SettingDef } from '@/game/settings';
import { fetchSettingRows, resetSetting, saveSetting, type SettingRow } from '@/data/admin';
import type { TextKey } from '@/i18n';
import { SettingsIndex } from '@/ui/admin/SettingsIndex';
import { ShopSection } from '@/ui/admin/ShopSection';
import { sectionId } from '@/ui/admin/settingsIndex';

const ERRORS = { nan: 'admin.settings.errNan', range: 'admin.settings.errRange', integer: 'admin.settings.errInteger' } as const;

/** Editor de las opciones y variables del juego: valida, guarda, restablece y deja constancia en el registro. */
export function SettingsTab() {
  const t = useT();
  const lang = useLang((s) => s.lang);
  const [rows, setRows] = useState<Map<string, SettingRow> | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const reload = async () => {
    const list = await fetchSettingRows();
    applySettings(list);
    setRows(new Map(list.map((r) => [r.key, r])));
    setDrafts({});
  };
  useEffect(() => {
    reload().catch((e) => setMessage({ kind: 'error', text: e instanceof Error ? e.message : String(e) }));
  }, []);

  const groups = useMemo(
    () => SETTING_GROUPS.map((g) => ({ group: g, defs: SETTING_DEFS.filter((d) => d.group === g) })),
    [],
  );

  const current = (d: SettingDef) => getSetting(d.key);
  const draftOf = (d: SettingDef) => drafts[d.key] ?? String(current(d));

  const save = async (d: SettingDef) => {
    const parsed = parseSetting(d, draftOf(d));
    if (!parsed.ok) {
      setMessage({ kind: 'error', text: t(ERRORS[parsed.error] as TextKey, { name: d.label[lang], min: d.min, max: d.max }) });
      return;
    }
    setBusy(d.key);
    setMessage(null);
    try {
      await saveSetting(d.key, parsed.value, current(d));
      await reload();
      setMessage({ kind: 'ok', text: t('admin.settings.saved', { name: d.label[lang] }) });
    } catch (e) {
      setMessage({ kind: 'error', text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(null);
    }
  };

  const reset = async (d: SettingDef) => {
    setBusy(d.key);
    setMessage(null);
    try {
      await resetSetting(d.key, current(d));
      await reload();
      setMessage({ kind: 'ok', text: t('admin.settings.resetDone', { name: d.label[lang] }) });
    } catch (e) {
      setMessage({ kind: 'error', text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(null);
    }
  };

  if (!rows && !message) return <p>{t('common.loading')}</p>;

  return (
    <div className="admin__settings-layout">
      <SettingsIndex ready={!!rows} />
      <div className="admin__settings">
      <p className="admin__hint">{t('admin.settings.intro')}</p>
      {message && <p className={message.kind === 'ok' ? 'admin__msg admin__msg--ok' : 'admin__msg admin__msg--error'} role="status">{message.text}</p>}
      {rows && groups.map(({ group, defs }) => (
        <section key={group} id={sectionId(group)} className="admin__group">
          <h2>{t(`admin.group.${group}` as TextKey)}</h2>
          {defs.map((d) => {
            const overridden = rows.has(d.key);
            const changed = draftOf(d) !== String(current(d));
            const zone = /^wild\.([a-z_]+)\.min$/.exec(d.key)?.[1];
            return (
              <div key={d.key} id={zone ? sectionId(`zone-${zone}`) : undefined} className={overridden ? 'admin__row admin__row--changed' : 'admin__row'}>
                <div className="admin__row-text">
                  <b>{d.label[lang]}</b>
                  <small>{d.desc[lang]}</small>
                  <small className="admin__key">{d.key} · {t('admin.settings.default', { n: d.default })} · {d.min}–{d.max}</small>
                </div>
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label={d.label[lang]}
                  value={draftOf(d)}
                  disabled={busy !== null}
                  onChange={(e) => setDrafts((x) => ({ ...x, [d.key]: e.target.value }))}
                  onKeyDown={(e) => e.key === 'Enter' && changed && void save(d)}
                />
                <button type="button" disabled={busy !== null || !changed} onClick={() => void save(d)}>{t('admin.settings.save')}</button>
                <button type="button" className="secondary" disabled={busy !== null || !overridden} onClick={() => void reset(d)}>{t('admin.settings.reset')}</button>
              </div>
            );
          })}
        </section>
      ))}
      {rows && <ShopSection />}
      </div>
    </div>
  );
}
