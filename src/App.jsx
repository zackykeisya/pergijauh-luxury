import { useMemo, useState } from 'react';
import { MODELS, PAINTS, WHEELS, WHEEL_COLORS, STANCES, INTERIORS, PLATE_PRICE } from './data/carOptions';
import { formatPrice } from './utils/formatPrice';
import HeaderBar from './components/HeaderBar';
import { OptionAccordion, Swatch, Chip } from './components/OptionAccordion';
import PriceFooter from './components/PriceFooter';
import SpecModal from './components/SpecModal';
import CarViewport from './scene3d/CarViewport';

const by = (list, id) => list.find((x) => x.id === id);

export default function App() {
  const [modelId, setModelId] = useState('rahayu');
  const [paintId, setPaintId] = useState('yellow');
  const [wheelId, setWheelId] = useState('sport5');
  const [wcId, setWcId] = useState('chrome');
  const [stanceId, setStanceId] = useState('street');
  const [intId, setIntId] = useState('black');
  const [plate, setPlate] = useState('RAHAYU 77');
  const [open, setOpen] = useState(false);
  const [cmd, setCmd] = useState(null);
  const [sec, setSec] = useState('model');
  const [modal, setModal] = useState(false);

  const model = by(MODELS, modelId), paint = by(PAINTS, paintId), wheel = by(WHEELS, wheelId),
    wheelColor = by(WHEEL_COLORS, wcId), stance = by(STANCES, stanceId), interior = by(INTERIORS, intId);
  const plateCustom = plate.trim().length > 0;
  const rows = useMemo(() => [
    { k: 'Model', v: `${model.name} — ${model.sub}`, p: model.price }, { k: 'Cat bodi', v: paint.name, p: paint.price },
    { k: 'Velg', v: `${wheel.name} / ${wheelColor.name}`, p: wheel.price + wheelColor.price }, { k: 'Stance', v: stance.name, p: stance.price },
    { k: 'Interior', v: interior.name, p: interior.price }, { k: 'Plat / Badge', v: plate.trim() || 'Default', p: plateCustom ? PLATE_PRICE : 0 },
  ], [model, paint, wheel, wheelColor, stance, interior, plate, plateCustom]);
  const total = rows.reduce((s, r) => s + r.p, 0);
  const toggle = (id) => setSec(sec === id ? '' : id);
  const pickModel = (m) => { setModelId(m.id); setPaintId(m.def); setOpen(false); setCmd({ type: 'preset', value: 'hero', t: Date.now() }); };
  const cam = (c) => setCmd({ ...c, t: Date.now() });

  return (
    <div className="app">
      <HeaderBar model={model} />
      <main className="main">
        <CarViewport config={{ model, paint, wheel, wheelColor, stance, interior, plate }} open={open} onOpen={setOpen} command={cmd} onCam={cam} />
        <aside className="panel">
          <OptionAccordion title="Model" summary={model.name} open={sec === 'model'} onToggle={() => toggle('model')}>
            <div className="list">{MODELS.map((m) => <Chip key={m.id} active={m.id === modelId} onClick={() => pickModel(m)} sub={`${m.note} · ${formatPrice(m.price)}`}>{m.name} <b>{m.sub}</b></Chip>)}</div>
          </OptionAccordion>
          <OptionAccordion title="Body Paint" summary={paint.name} open={sec === 'paint'} onToggle={() => toggle('paint')}>
            <div className="swatches">{PAINTS.map((p) => <Swatch key={p.id} hex={p.hex} name={p.name} active={p.id === paintId} onClick={() => setPaintId(p.id)} />)}</div>
            <p className="hint">{paint.name}{paint.price ? ` · +${formatPrice(paint.price)}` : ' · termasuk'}</p>
          </OptionAccordion>
          <OptionAccordion title="Wheel & Stance" summary={`${wheel.name} · ${stance.name}`} open={sec === 'wheel'} onToggle={() => toggle('wheel')}>
            <div className="list">{WHEELS.map((w) => <Chip key={w.id} active={w.id === wheelId} onClick={() => setWheelId(w.id)} sub={`+${formatPrice(w.price)}`}>{w.name}</Chip>)}</div>
            <div className="swatches">{WHEEL_COLORS.map((c) => <Swatch key={c.id} hex={c.hex} name={c.name} active={c.id === wcId} onClick={() => setWcId(c.id)} />)}</div>
            <div className="list">{STANCES.map((s) => <Chip key={s.id} active={s.id === stanceId} onClick={() => setStanceId(s.id)} sub={s.price ? `+${formatPrice(s.price)}` : 'termasuk'}>{s.name}</Chip>)}</div>
          </OptionAccordion>
          <OptionAccordion title="Interior & Plate" summary={interior.name} open={sec === 'int'} onToggle={() => toggle('int')}>
            <div className="swatches">{INTERIORS.map((i) => <Swatch key={i.id} hex={i.hex} name={i.name} active={i.id === intId} onClick={() => setIntId(i.id)} />)}</div>
            <label className="field">Plat / badge custom
              <input value={plate} maxLength={12} onChange={(e) => setPlate(e.target.value.toUpperCase())} placeholder="Maks. 12 karakter" />
              <small>{plate.length}/12 · tampil langsung di plat depan & belakang</small>
            </label>
          </OptionAccordion>
        </aside>
      </main>
      <PriceFooter total={total} onSummary={() => setModal(true)} />
      {modal && <SpecModal rows={rows} total={total} onClose={() => setModal(false)} />}
    </div>
  );
}