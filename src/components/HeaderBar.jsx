export default function HeaderBar({ model }) {
  return (
    <header className="header">
      <div className="brand">Pergijauh <span>Luxury</span></div>
      <div className="now"><strong>{model.name}</strong> {model.sub}</div>
    </header>
  );
}