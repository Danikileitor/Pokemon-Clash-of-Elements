import { useEffect, useState } from 'react';
import { useT, useLang, type TextKey } from '@/i18n';
import { DEFAULT_BUY_PRICES, DEFAULT_SHOP_STOCK, SHOP_NAMES, applyShopConfig } from '@/battle/shop';
import { fetchShopConfig, saveShopPrice, setShopStock, type ShopConfig } from '@/data/shopConfig';
import { sectionId } from '@/ui/admin/settingsIndex';
import { parsePrice } from '@/ui/admin/shopPrice';

const ITEMS = Object.keys(DEFAULT_BUY_PRICES);
const SHOPS = Object.keys(DEFAULT_SHOP_STOCK);
const itemName = (id: string) => `item.${id}` as TextKey;

/** Tienda de Garra: qué vende cada tienda y a qué precio base. Los cambios valen al instante en el servidor. */
export function ShopSection() {
  const t = useT();
  const lang = useLang((s) => s.lang);
  const [config, setConfig] = useState<ShopConfig | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  const reload = async () => {
    const c = await fetchShopConfig();
    applyShopConfig(c);
    setConfig(c);
    setDrafts({});
  };
  useEffect(() => {
    reload().catch((e) => setMessage({ kind: 'error', text: e instanceof Error ? e.message : String(e) }));
  }, []);

  const run = async (key: string, action: () => Promise<void>, ok: string) => {
    setBusy(key);
    setMessage(null);
    try {
      await action();
      await reload();
      setMessage({ kind: 'ok', text: ok });
    } catch (e) {
      setMessage({ kind: 'error', text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusy(null);
    }
  };

  const toggle = (zone: string, item: string, on: boolean) =>
    run(`${zone}:${item}`, () => setShopStock(zone, item, on), t(on ? 'admin.shop.added' : 'admin.shop.removed', { item: t(itemName(item)), shop: SHOP_NAMES[zone]![lang] }));

  const price = (item: string) => config?.prices[item] ?? DEFAULT_BUY_PRICES[item]!;
  const draftOf = (item: string) => drafts[item] ?? String(price(item));
  const savePrice = (item: string, value: number) =>
    run(`price:${item}`, () => saveShopPrice(item, value, price(item)), t('admin.shop.priceSaved', { item: t(itemName(item)), n: value }));

  return (
    <section id={sectionId('shop')} className="admin__group">
      <h2>{t('admin.shop.title')}</h2>
      <p className="admin__hint">{t('admin.shop.intro')}</p>
      {message && <p className={message.kind === 'ok' ? 'admin__msg admin__msg--ok' : 'admin__msg admin__msg--error'} role="status">{message.text}</p>}
      {!config && !message && <p>{t('common.loading')}</p>}

      {config && SHOPS.map((zone) => {
        const stock = new Set(config.stock[zone] ?? []);
        return (
          <div key={zone} id={sectionId(`shop-${zone}`)} className="admin__shop">
            <h3>{SHOP_NAMES[zone]![lang]} <small className="admin__key">{zone} · {t('admin.shop.count', { n: stock.size, total: ITEMS.length })}</small></h3>
            <div className="admin__shop-items">
              {ITEMS.map((item) => (
                <label key={item} className={stock.has(item) ? 'admin__shop-item admin__shop-item--on' : 'admin__shop-item'}>
                  <input type="checkbox" checked={stock.has(item)} disabled={busy !== null} onChange={(e) => void toggle(zone, item, e.target.checked)} />
                  <span>{t(itemName(item))}</span>
                  <small>{price(item)}</small>
                </label>
              ))}
            </div>
          </div>
        );
      })}

      {config && (
        <div id={sectionId('shop-prices')} className="admin__shop">
          <h3>{t('admin.shop.prices')}</h3>
          <p className="admin__hint">{t('admin.shop.pricesHint')}</p>
          {ITEMS.map((item) => {
            const draft = draftOf(item);
            const changed = draft !== String(price(item));
            const custom = price(item) !== DEFAULT_BUY_PRICES[item];
            const value = parsePrice(draft);
            return (
              <div key={item} className={custom ? 'admin__row admin__row--changed' : 'admin__row'}>
                <div className="admin__row-text">
                  <b>{t(itemName(item))}</b>
                  <small className="admin__key">{item} · {t('admin.settings.default', { n: DEFAULT_BUY_PRICES[item]! })} · 1–100000</small>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label={t(itemName(item))}
                  value={draft}
                  disabled={busy !== null}
                  onChange={(e) => setDrafts((x) => ({ ...x, [item]: e.target.value }))}
                  onKeyDown={(e) => e.key === 'Enter' && changed && value !== null && void savePrice(item, value)}
                />
                <button type="button" disabled={busy !== null || !changed || value === null} onClick={() => value !== null && void savePrice(item, value)}>{t('admin.settings.save')}</button>
                <button type="button" className="secondary" disabled={busy !== null || !custom} onClick={() => void savePrice(item, DEFAULT_BUY_PRICES[item]!)}>{t('admin.settings.reset')}</button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
