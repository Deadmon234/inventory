import { WorkspaceShell } from "@/components/workspace-shell";
import ProfileContent from "./profile-content";

// Encadre l’écran de profil avec la navigation commune.
export default function ProfilePage() {
  return <WorkspaceShell activeSection="profile"><ProfileContent /></WorkspaceShell>;
}
