import { WorkspaceShell } from "@/components/workspace-shell";
import TeamContent from "./team-content";

// Relie la route de gestion des comptes au contenu de l’équipe.
export default function TeamPage() {
  return (
    <WorkspaceShell activeSection="team">
      <TeamContent />
    </WorkspaceShell>
  );
}
