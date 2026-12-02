export function OptionAccordion({ title, summary, open, onToggle, children }) {
  return (
    <section className={`acc ${open ? 'open' : ''}`}>
      <button className="acc-head" onClick={onToggle} aria-expanded={open}>
        <span>{title}</span><em>{summary}</em><i aria-hidden="true">{open ? '−' : '+'}</i>
      </button>
      {open && <div className="acc-body">{children}</div>}
    </section>
  );
}
export const Swatch = ({ hex, name, active, onClick }) => (
  <button className={`swatch ${active ? 'on' : ''}`} style={{ '--c': hex }} title={name} aria-label={name} aria-pressed={active} onClick={onClick} />
);
export const Chip = ({ active, onClick, children, sub }) => (
  <button className={`chip ${active ? 'on' : ''}`} aria-pressed={active} onClick={onClick}>{children}{sub && <small>{sub}</small>}</button>
);