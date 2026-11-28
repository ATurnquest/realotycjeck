import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";

export default function PageShell({ children }) {
  return (
    <div className="flex min-h-svh flex-col overflow-x-clip">
      <SiteHeader />
      <main className="min-w-0 flex-1 px-4 pb-8 pt-6 sm:px-6 sm:pt-9">{children}</main>
      <SiteFooter />
    </div>
  );
}