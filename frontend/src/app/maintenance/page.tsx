import { WorkspaceShell } from "@/components/workspace-shell";
import MaintenanceContent from "./maintenance-content";

// Relie la route Maintenance à son interface de gestion.
export default function MaintenancePage() {
  return (
    <WorkspaceShell activeSection="maintenance">
      <MaintenanceContent />
    </WorkspaceShell>
  );
}
