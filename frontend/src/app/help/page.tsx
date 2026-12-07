import { WorkspaceShell } from "@/components/workspace-shell";
import HelpContent from "./help-content";

// Présente le centre d’aide dans la structure commune de la plateforme.
export default function HelpPage() {
  return <WorkspaceShell activeSection="help"><HelpContent /></WorkspaceShell>;
}
