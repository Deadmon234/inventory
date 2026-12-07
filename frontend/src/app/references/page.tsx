import { WorkspaceShell } from "@/components/workspace-shell";
import ReferencesContent from "./references-content";

// Présente les références de la plateforme dans la navigation principale.
export default function ReferencesPage() {
  return (
    <WorkspaceShell activeSection="references">
      <ReferencesContent />
    </WorkspaceShell>
  );
}
