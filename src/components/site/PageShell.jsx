import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";

export default function PageShell({ children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1 px-4 pb-14 pt-6 sm:px-6">{children}</main>
      <SiteFooter />
    </div>
  );
}