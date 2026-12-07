import { WorkspaceShell } from "@/components/workspace-shell";
import SettingsContent from "./settings-content";

// Encadre les réglages de la plateforme avec sa navigation commune.
export default function SettingsPage() {
  return <WorkspaceShell activeSection="settings"><SettingsContent /></WorkspaceShell>;
}
