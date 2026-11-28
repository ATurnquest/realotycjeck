export default function ModeCard({ icon: Icon, title, subtitle, tone, children }) {
  return (
    <section className={`mode-card tone-${tone}`}>
      <span className="mode-icon" aria-hidden="true"><Icon size={25} /></span>
      <h2>{title}</h2>
      <p>{subtitle}</p>
      <div className="mode-actions">{children}</div>
    </section>
  );
}
