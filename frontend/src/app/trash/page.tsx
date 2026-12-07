import { WorkspaceShell } from "@/components/workspace-shell";
import TrashContent from "./trash-content";

// Affiche la corbeille dans l’enveloppe de navigation commune.
export default function TrashPage() {
  return (
    <WorkspaceShell activeSection="trash">
      <TrashContent />
    </WorkspaceShell>
  );
}
