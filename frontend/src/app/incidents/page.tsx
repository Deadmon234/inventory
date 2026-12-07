import { WorkspaceShell } from "@/components/workspace-shell";
import IncidentsContent from "./incidents-content";

// Relie la route des incidents à son contenu métier.
export default function IncidentsPage() {
  return (
    <WorkspaceShell activeSection="incidents">
      <IncidentsContent />
    </WorkspaceShell>
  );
}
