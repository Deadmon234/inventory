import { WorkspaceShell } from "@/components/workspace-shell";
import NotificationsContent from "./notifications-content";

export default function NotificationsPage() {
  return (
    <WorkspaceShell activeSection="notifications">
      <NotificationsContent />
    </WorkspaceShell>
  );
}
