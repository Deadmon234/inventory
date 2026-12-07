import { WorkspaceShell } from "@/components/workspace-shell";
import AssignmentsContent from "./assignments-content";

// Relie la route des affectations à son contenu et à la navigation active.
export default function AssignmentsPage() {
  return (
    <WorkspaceShell activeSection="assignments">
      <AssignmentsContent />
    </WorkspaceShell>
  );
}
