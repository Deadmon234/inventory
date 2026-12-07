import { WorkspaceShell } from "@/components/workspace-shell";
import NotificationsContent from "./notifications-content";

// Affiche le centre de notifications dans la navigation de l’application.
export default function NotificationsPage() {
  return (
    <WorkspaceShell activeSection="notifications">
      <NotificationsContent />
    </WorkspaceShell>
  );
}
