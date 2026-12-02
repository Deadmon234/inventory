import { WorkspaceShell } from "@/components/workspace-shell";
import HelpContent from "./help-content";

export default function HelpPage() {
  return <WorkspaceShell activeSection="help"><HelpContent /></WorkspaceShell>;
}
