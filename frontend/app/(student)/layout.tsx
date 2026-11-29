import { StudentAuthGuard } from "@/components/student-auth-guard";

export default function StudentProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <StudentAuthGuard>{children}</StudentAuthGuard>;
}
