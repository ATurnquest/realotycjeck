import { Link } from "@tanstack/react-router";

const NAV = [
  { to: "/play/spot", label: "Play" },
  { to: "/evidence", label: "Evidence" },
];

export default function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header-inner mx-auto max-w-5xl">
        <Link to="/" className="site-brand">
          Outwit
        </Link>
        <nav aria-label="Main navigation">
          {NAV.map(({ to, label }) => (
            <Link key={to} to={to} className="site-nav-link">{label}</Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
