import { Link } from "@tanstack/react-router";
import { Eye } from "lucide-react";

const NAV = [
  { to: "/play/spot", label: "Play" },
  { to: "/classroom", label: "Classroom" },
  { to: "/join", label: "Join" },
  { to: "/evidence", label: "Evidence" },
];

export default function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header-inner mx-auto max-w-5xl">
        <Link to="/" className="site-brand">
          <span><Eye size={22} aria-hidden="true" /></span>
          RealityCheck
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
