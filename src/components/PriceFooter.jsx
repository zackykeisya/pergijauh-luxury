import { formatPrice } from '../utils/formatPrice';
export default function PriceFooter({ total, onSummary }) {
  return (
    <footer className="footer">
      <div className="total"><small>Total Estimasi</small><strong>{formatPrice(total)}</strong></div>
      <button className="cta" onClick={onSummary}>Lihat Ringkasan Build</button>
      <div className="credit">© by zackykeisya</div>
    </footer>
  );
}