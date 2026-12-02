import { WorkspaceShell } from "@/components/workspace-shell";
import AssignmentsContent from "./assignments-content";

export default function AssignmentsPage() {
  return (
    <WorkspaceShell activeSection="assignments">
      <AssignmentsContent />
    </WorkspaceShell>
  );
}
