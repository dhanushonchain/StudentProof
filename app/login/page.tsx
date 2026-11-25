"use client";

import { useRouter } from "next/navigation";
import { LoginModal } from "./LoginModal";

export default function LoginPage() {
  const router = useRouter();

  return <LoginModal onClose={() => router.push("/")} />;
}
