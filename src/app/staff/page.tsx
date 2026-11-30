import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { StaffPortal } from "@/components/StaffPortal";

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role !== Role.STAFF && user.role !== Role.ADMIN) {
    redirect("/student");
  }

  return <StaffPortal initialUser={user} />;
}
