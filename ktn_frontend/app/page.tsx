import { KitchenAuthGuard } from "@/components/kitchen-auth-guard";
import KitchenDashboardPage from "@/app/(kitchen)/dashboard/page";

export default function Home() {
  return (
    <KitchenAuthGuard>
      <KitchenDashboardPage />
    </KitchenAuthGuard>
  );
}
