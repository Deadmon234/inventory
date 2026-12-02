import { WorkspaceShell } from "@/components/workspace-shell";
import ReportsContent from "./reports-content";

export default function ReportsPage() {
  return (
    <WorkspaceShell activeSection="reports">
      <ReportsContent />
    </WorkspaceShell>
  );
}
