import { WorkspaceShell } from "@/components/workspace-shell";
import InventoryContent from "./inventory-content";

export default function InventoryPage() {
  return (
    <WorkspaceShell activeSection="inventory">
      <InventoryContent />
    </WorkspaceShell>
  );
}
