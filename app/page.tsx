import { auth } from "@/auth";
import PrismaHero from "@/components/hero/Hero";
import type { ProfileMenuUser } from "@/components/profile-menu/profile-menu";

export default async function DemoOne() {
  const session = await auth();

  const user: ProfileMenuUser | null = session && !session.user?.businessId
    ? {
        name: session.user?.name ?? "Dhanush Yangola",
        image: session.user?.image ?? null,
        email: session.user?.email ?? undefined,
      }
    : null;

  return (
    <>
      <PrismaHero user={user} />
    </>
  );
}
