import { WorkspaceShell } from "@/components/workspace-shell";
import ReferencesContent from "./references-content";

export default function ReferencesPage() {
  return (
    <WorkspaceShell activeSection="references">
      <ReferencesContent />
    </WorkspaceShell>
  );
}
