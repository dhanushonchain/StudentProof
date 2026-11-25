import { auth } from "@/auth";
import { DashNavigation } from "@/components/nav-bar/dash-nav-bar";
import { WebsiteNav } from "@/components/website-nav/WebsiteNav";
import DocsContent from "./DocsContent";

export default async function DocsPage() {
  const session = await auth();
  const student = session && !session.user?.businessId
    ? {
        name: session.user?.name ?? "Student",
        image: session.user?.image ?? null,
        email: session.user?.email ?? undefined,
      }
    : null;

  return (
    <main className="min-h-screen bg-white text-[#021F94]">
      {student ? <DashNavigation context="other" user={student} /> : <WebsiteNav />}
      <DocsContent />
    </main>
  );
}
