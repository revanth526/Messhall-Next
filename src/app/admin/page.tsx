import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { AdminPortal } from "@/components/AdminPortal";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role !== Role.ADMIN) {
    redirect(user.role === Role.STAFF ? "/staff" : "/student");
  }

  return <AdminPortal initialUser={user} />;
}
