import { WorkspaceShell } from "@/components/workspace-shell";
import DashboardContent from "./dashboard-content";

export default function Home() {
  return (
    <WorkspaceShell activeSection="dashboard">
      <DashboardContent />
    </WorkspaceShell>
  );
}
