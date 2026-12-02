import { WorkspaceShell } from "@/components/workspace-shell";
import TeamContent from "./team-content";

export default function TeamPage() {
  return (
    <WorkspaceShell activeSection="team">
      <TeamContent />
    </WorkspaceShell>
  );
}
