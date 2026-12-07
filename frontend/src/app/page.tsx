import { WorkspaceShell } from "@/components/workspace-shell";
import DashboardContent from "./dashboard-content";

// Affiche le tableau de bord dans l’enveloppe de navigation commune.
export default function Home() {
  return (
    <WorkspaceShell activeSection="dashboard">
      <DashboardContent />
    </WorkspaceShell>
  );
}
