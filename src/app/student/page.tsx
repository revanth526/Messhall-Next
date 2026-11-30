import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { StudentPortal } from "@/components/StudentPortal";

export const dynamic = "force-dynamic";

export default async function StudentPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  return <StudentPortal initialUser={user} />;
}
