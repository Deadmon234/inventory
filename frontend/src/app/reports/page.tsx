import { WorkspaceShell } from "@/components/workspace-shell";
import ReportsContent from "./reports-content";

// Affiche les rapports dans l’espace de travail commun.
export default function ReportsPage() {
  return (
    <WorkspaceShell activeSection="reports">
      <ReportsContent />
    </WorkspaceShell>
  );
}
