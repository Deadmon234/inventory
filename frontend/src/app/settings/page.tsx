import { WorkspaceShell } from "@/components/workspace-shell";
import SettingsContent from "./settings-content";

export default function SettingsPage() {
  return <WorkspaceShell activeSection="settings"><SettingsContent /></WorkspaceShell>;
}
