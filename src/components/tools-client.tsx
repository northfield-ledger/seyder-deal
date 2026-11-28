'use client';

import { useState } from 'react';
import { financing, fondsDuties, gainTax, lbo, shareDuties } from '@/lib/tools';

type L = Record<string, string>;
const eur = (n: number, locale: string) => new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
const pct = (n: number, locale: string, d = 1) => new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: d }).format(n);
const x = (n: number, locale: string) => `${n.toLocaleString(locale, { maximumFractionDigits: 1 })}x`;

function Num({ label, value, set, step, max }: { label: string; value: number; set: (n: number) => void; step?: number; max?: number }) {
  return (
    <label>{label}
      <input type="number" inputMode="decimal" min={0} max={max} step={step ?? 1000} value={Number.isFinite(value) ? value : 0}
        onChange={(e) => set(Math.max(0, Number(e.target.value) || 0))} />
    </label>
  );
}

function Rows({ rows }: { rows: [string, string][] }) {
  return <dl className="facts">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

export function FinancingCalc({ l, locale }: { l: L; locale: string }) {
  const [price, setPrice] = useState(800000);
  const [equity, setEquity] = useState(200000);
  const [vendor, setVendor] = useState(0);
  const [rate, setRate] = useState(4.5);
  const [years, setYears] = useState(7);
  const [ebitda, setEbitda] = useState(180000);
  const r = financing(price, equity, vendor, rate, Math.max(1, years), ebitda);
  const verdict = r.coverage == null ? null : r.coverage >= 1.5 ? l.ok : r.coverage >= 1.2 ? l.tight : l.weak;
  return (
    <div className="calc">
      <div className="form">
        <div className="row"><Num label={l.price} value={price} set={setPrice} /><Num label={l.ebitda} value={ebitda} set={setEbitda} /></div>
        <div className="row"><Num label={l.equity} value={equity} set={setEquity} /><Num label={l.vendor} value={vendor} set={setVendor} /></div>
        <div className="row"><Num label={l.rate} value={rate} set={setRate} step={0.1} max={30} /><Num label={l.years} value={years} set={setYears} step={1} max={20} /></div>
      </div>
      <section className="result" aria-live="polite">
        <p className="muted">{l.annuity}</p>
        <p className="big">{eur(r.annuity, locale)}</p>
        <Rows rows={[
          [l.debt, eur(r.debt, locale)], [l.monthly, eur(r.monthly, locale)], [l.interest, eur(r.interest, locale)],
          [l.equityShare, pct(r.equityShare, locale, 0)],
          [l.leverage, r.leverage == null ? '-' : x(r.leverage, locale)], [l.coverage, r.coverage == null ? '-' : x(r.coverage, locale)],
        ]} />
        {verdict && <p><strong>{verdict}</strong></p>}
        <p className="small muted">{l.note}</p>
      </section>
    </div>
  );
}

export function FondsCalc({ l }: { l: L }) {
  const [price, setPrice] = useState(250000);
  const [family, setFamily] = useState(false);
  const r = fondsDuties(price, family);
  return (
    <div className="calc">
      <div className="form">
        <Num label={l.price} value={price} set={setPrice} />
        <label className="check"><input type="checkbox" checked={family} onChange={(e) => setFamily(e.target.checked)} /> {l.family}</label>
      </div>
      <section className="result" aria-live="polite">
        <p className="muted">{l.total}</p>
        <p className="big">{eur(r.total, 'fr')}</p>
        <Rows rows={[[l.t1, eur(0, 'fr')], [l.t2, eur(r.t2, 'fr')], [l.t3, eur(r.t3, 'fr')], [l.rate, pct(r.rate, 'fr', 2)]]} />
      </section>
    </div>
  );
}

export function SharesCalc({ l }: { l: L }) {
  const [kind, setKind] = useState<'actions' | 'parts' | 'immo'>('parts');
  const [price, setPrice] = useState(500000);
  const [sold, setSold] = useState(100);
  const [total, setTotal] = useState(100);
  const r = shareDuties(kind, price, sold, total);
  return (
    <div className="calc">
      <div className="form">
        <label>{l.kind}
          <select value={kind} onChange={(e) => setKind(e.target.value as 'actions' | 'parts' | 'immo')}>
            <option value="parts">{l.parts}</option><option value="actions">{l.actions}</option><option value="immo">{l.immo}</option>
          </select>
        </label>
        <Num label={l.price} value={price} set={setPrice} />
        {kind === 'parts' && <div className="row"><Num label={l.sold} value={sold} set={setSold} step={1} /><Num label={l.totalParts} value={total} set={setTotal} step={1} /></div>}
      </div>
      <section className="result" aria-live="polite">
        <p className="muted">{l.total}</p>
        <p className="big">{eur(r.total, 'fr')}</p>
        <Rows rows={[[l.allowance, eur(r.allowance, 'fr')], [l.base, eur(r.base, 'fr')]]} />
      </section>
    </div>
  );
}

export function GainCalc({ l }: { l: L }) {
  const [price, setPrice] = useState(1000000);
  const [cost, setCost] = useState(50000);
  const [ret, setRet] = useState(false);
  const r = gainTax(price, cost, ret);
  return (
    <div className="calc">
      <div className="form">
        <div className="row"><Num label={l.price} value={price} set={setPrice} /><Num label={l.cost} value={cost} set={setCost} /></div>
        <label className="check"><input type="checkbox" checked={ret} onChange={(e) => setRet(e.target.checked)} /> {l.retirement}</label>
      </div>
      <section className="result" aria-live="polite">
        <p className="muted">{l.total}</p>
        <p className="big">{eur(r.total, 'fr')}</p>
        <Rows rows={[[l.gain, eur(r.gain, 'fr')], [l.ir, eur(r.ir, 'fr')], [l.social, eur(r.social, 'fr')], [l.net, eur(r.net, 'fr')], [l.rate, pct(r.rate, 'fr')]]} />
      </section>
    </div>
  );
}

export function LboCalc({ l, locale }: { l: L; locale: string }) {
  const [price, setPrice] = useState(2000000);
  const [ebitda, setEbitda] = useState(400000);
  const [equity, setEquity] = useState(600000);
  const [vendor, setVendor] = useState(200000);
  const [rate, setRate] = useState(5);
  const [growth, setGrowth] = useState(3);
  const [capex, setCapex] = useState(15);
  const [tax, setTax] = useState(25);
  const [exit, setExit] = useState(5);
  const r = lbo({ price, ebitda, equity, vendor, rate, growth, capex, tax, exit });
  return (
    <div className="calc">
      <div className="form">
        <div className="row"><Num label={l.price} value={price} set={setPrice} /><Num label={l.ebitda} value={ebitda} set={setEbitda} /></div>
        <div className="row"><Num label={l.equity} value={equity} set={setEquity} /><Num label={l.vendor} value={vendor} set={setVendor} /></div>
        <div className="row"><Num label={l.rate} value={rate} set={setRate} step={0.1} max={30} /><Num label={l.growth} value={growth} set={setGrowth} step={0.5} max={50} /></div>
        <div className="row"><Num label={l.capex} value={capex} set={setCapex} step={1} max={100} /><Num label={l.tax} value={tax} set={setTax} step={1} max={60} /></div>
        <Num label={l.exit} value={exit} set={setExit} step={0.5} max={30} />
      </div>
      <section className="result" aria-live="polite">
        <p className="muted">{l.irr}</p>
        <p className="big">{r.irr == null ? '-' : pct(r.irr, locale)}</p>
        <Rows rows={[
          [l.mom, r.mom == null ? '-' : x(r.mom, locale)], [l.exitEquity, eur(r.exitEquity, locale)], [l.ev, eur(r.ev, locale)],
          [l.debt0, eur(r.debt0, locale)], [l.entry, r.entry == null ? '-' : x(r.entry, locale)], [l.leverage, r.leverage == null ? '-' : x(r.leverage, locale)],
        ]} />
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>{l.year}</th><th className="num">EBITDA</th><th className="num">{l.fcf}</th><th className="num">{l.debtEnd}</th></tr></thead>
            <tbody>{r.years.map((y) => <tr key={y.y}><td>{y.y}</td><td className="num">{eur(y.ebitda, locale)}</td><td className="num">{eur(y.fcf, locale)}</td><td className="num">{eur(y.debt, locale)}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
