import { ProtectedLayout } from "@/components/layout/protected-layout";
import { StartupWizard } from "@/components/marketplace/startup-wizard";

export default function NewStartupPage() {
  return (
    <ProtectedLayout>
      <StartupWizard />
    </ProtectedLayout>
  );
}
