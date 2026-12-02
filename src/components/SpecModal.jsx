import { useState } from 'react';
import { formatPrice } from '../utils/formatPrice';

export default function SpecModal({ rows, total, onClose }) {
  const [copied, setCopied] = useState(false);
  const text = ['PERGIJAUH LUXURY — BUILD SPEC', ...rows.map((r) => `${r.k}: ${r.v}${r.p ? ` (+${formatPrice(r.p)})` : ''}`), `Total Estimasi: ${formatPrice(total)}`, '© by zackykeisya'].join('\n');
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); }
    catch { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); }
    setCopied(true); setTimeout(() => setCopied(false), 1800);
  };
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Ringkasan Build" onClick={(e) => e.stopPropagation()}>
        <h2>Ringkasan Build</h2>
        <dl>{rows.map((r) => <div key={r.k}><dt>{r.k}</dt><dd>{r.v}{r.p ? <small>+{formatPrice(r.p)}</small> : null}</dd></div>)}</dl>
        <div className="modal-total"><span>Total Estimasi</span><strong>{formatPrice(total)}</strong></div>
        <div className="modal-actions">
          <button className="cta" onClick={copy}>{copied ? 'Tersalin' : 'Salin Spesifikasi'}</button>
          <button className="ghost" onClick={onClose}>Tutup</button>
        </div>
      </div>
    </div>
  );
}