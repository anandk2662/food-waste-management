import { KitchenAuthGuard } from "@/components/kitchen-auth-guard";

export default function KitchenProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <KitchenAuthGuard>{children}</KitchenAuthGuard>;
}
