import { WorkspaceShell } from "@/components/workspace-shell";
import IncidentsContent from "./incidents-content";

export default function IncidentsPage() {
  return (
    <WorkspaceShell activeSection="incidents">
      <IncidentsContent />
    </WorkspaceShell>
  );
}
