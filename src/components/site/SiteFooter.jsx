import { Link } from "@tanstack/react-router";

export default function SiteFooter() {
  return (
    <footer className="border-t border-white/5 px-4 py-8 sm:px-6">
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-3 text-center sm:flex-row sm:justify-between sm:text-left">
        <p className="text-[11px] text-white/35">RealityCheck · learn the tells, check the source.</p>
        <div className="flex gap-4 text-[11px] text-white/40">
          <Link to="/play/spot" className="hover:text-white">Play</Link>
          <Link to="/join" className="hover:text-white">Join a class</Link>
          <Link to="/classroom" className="hover:text-white">Teach</Link>
        </div>
      </div>
    </footer>
  );
}