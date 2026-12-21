import { useEffect, useState } from 'react';
import { useGame } from '@/game/store';
import { loadBag, type Bag } from '@/data/battleData';
import { shopBuy, shopCraft, shopSell, type ShopResult } from '@/data/shopServer';
import { RECIPES, buy, stockFor, buyPrice, canCraft, craft, sell, sellPrice, type Recipe, type Wallet } from '@/battle/shop';
import { useT, type TextKey } from '@/i18n';

type Tab = 'buy' | 'sell' | 'craft';

const name = (id: string) => `item.${id}` as TextKey;
const desc = (id: string) => `item.${id}.desc` as TextKey;

/** Tienda del mercader: comprar, vender y fabricar objetos con materiales. Esc o «Salir» la cierran. */
export function ShopScreen() {
  const t = useT();
  const open = useGame((s) => s.shopOpen);
  const setOpen = useGame((s) => s.setShopOpen);
  const saveId = useGame((s) => s.saveId);
  const zoneId = useGame((s) => s.zoneId);
  const money = useGame((s) => s.money);
  const setMoney = useGame((s) => s.setMoney);

  const [bag, setBag] = useState<Bag | null>(null);
  const [tab, setTab] = useState<Tab>('buy');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !saveId) return;
    setTab('buy');
    setError(null);
    setBag(null);
    loadBag(saveId).then(setBag).catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [open, saveId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, setOpen]);

  if (!open) return null;

  /**
   * Aplica una operación: se ve al instante (vista previa) y la confirma el servidor, que calcula el resultado real
   * con los precios del juego. Si falla se vuelve a lo anterior.
   */
  const apply = async (preview: Wallet | null, run: (saveId: string) => Promise<ShopResult>) => {
    if (!preview || !bag || !saveId || busy) return;
    const before = bag;
    const beforeMoney = money;
    setBag(preview.bag);
    setMoney(preview.money);
    setBusy(true);
    try {
      const result = await run(saveId);
      setBag({ ...before, ...result.items });
      setMoney(result.money);
      setError(null);
    } catch (e) {
      setError(t('shop.saveError', { error: e instanceof Error ? e.message : String(e) }));
      setBag(before);
      setMoney(beforeMoney);
    } finally {
      setBusy(false);
    }
  };

  const wallet: Wallet | null = bag ? { bag, money } : null;
  const sellable = bag ? Object.keys(bag).filter((id) => (bag[id] ?? 0) > 0 && sellPrice(id) !== null) : [];

  return (
    <div className="shop" role="dialog" aria-label={t('shop.title')}>
      <div className="shop__panel">
        <header className="shop__header">
          <h2>{t('shop.title')}</h2>
          <span className="shop__money">{t('shop.money')}: <b>{money}</b></span>
          <button type="button" className="team__close" onClick={() => setOpen(false)} aria-label={t('shop.close')}>✕</button>
        </header>

        <div className="team__tabs" role="tablist">
          {(['buy', 'sell', 'craft'] as const).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'team__tab team__tab--on' : 'team__tab'} onClick={() => setTab(k)}>
              {t(`shop.tab.${k}` as TextKey)}
            </button>
          ))}
        </div>

        {error && <p className="quiz__msg quiz__msg--error" role="alert">{error}</p>}
        {!bag && !error && <p>{t('common.loading')}</p>}

        {wallet && tab === 'buy' && (
          <ul className="shop__list">
            {stockFor(zoneId).map((id) => {
              const price = buyPrice(id) ?? 0;
              return (
              <li key={id}>
                <div>
                  <b>{t(name(id))}</b> <small>{t('shop.have', { n: bag?.[id] ?? 0 })}</small>
                  <small>{t(desc(id))}</small>
                </div>
                <button type="button" disabled={busy || money < price} onClick={() => void apply(buy(wallet, id, 1, zoneId), (sid) => shopBuy(sid, id))}>
                  {t('shop.buyBtn')} · {t('shop.price', { n: price })}
                </button>
              </li>
              );
            })}
          </ul>
        )}

        {wallet && tab === 'sell' && (
          sellable.length === 0 ? (
            <p className="team__empty">{t('shop.nothingToSell')}</p>
          ) : (
            <ul className="shop__list">
              {sellable.map((id) => (
                <li key={id}>
                  <div>
                    <b>{t(name(id))}</b> <small>×{bag?.[id]}</small>
                  </div>
                  <button type="button" disabled={busy} onClick={() => void apply(sell(wallet, id), (sid) => shopSell(sid, id))}>
                    {t('shop.sellFor', { n: sellPrice(id) ?? 0 })}
                  </button>
                </li>
              ))}
            </ul>
          )
        )}

        {wallet && tab === 'craft' && (
          <>
            <p className="team__movehint">{t('shop.craftHint')}</p>
            <ul className="shop__list">
              {RECIPES.map((r: Recipe) => (
                <li key={r.id}>
                  <div>
                    <b>{t(name(r.output))}</b> <small>{t('shop.makes', { n: r.qty })} · {t('shop.have', { n: bag?.[r.output] ?? 0 })}</small>
                    <small>
                      {Object.entries(r.inputs).map(([id, n]) => `${t(name(id))} ${bag?.[id] ?? 0}/${n}`).join(' · ')}
                    </small>
                  </div>
                  <button type="button" disabled={busy || !canCraft(bag!, r)} onClick={() => void apply(craft(wallet, r), (sid) => shopCraft(sid, r.id))}>
                    {t('shop.craftBtn')}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
