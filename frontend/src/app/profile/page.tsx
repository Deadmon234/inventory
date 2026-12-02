import { WorkspaceShell } from "@/components/workspace-shell";
import ProfileContent from "./profile-content";

export default function ProfilePage() {
  return <WorkspaceShell activeSection="profile"><ProfileContent /></WorkspaceShell>;
}
