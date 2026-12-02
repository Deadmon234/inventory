import { WorkspaceShell } from "@/components/workspace-shell";
import MaintenanceContent from "./maintenance-content";

export default function MaintenancePage() {
  return (
    <WorkspaceShell activeSection="maintenance">
      <MaintenanceContent />
    </WorkspaceShell>
  );
}
