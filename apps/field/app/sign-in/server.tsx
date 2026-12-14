import { useRouter } from "expo-router";

import { ServerForm } from "@/features/enrolment/components/server-form";

export default function ServerRoute() {
  const router = useRouter();
  return <ServerForm onBack={() => router.back()} />;
}
// Route /sign-in/server: K1's other server (P87).
