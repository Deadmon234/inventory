import { WorkspaceShell } from "@/components/workspace-shell";
import InventoryContent from "./inventory-content";

// Présente l’inventaire dans l’enveloppe de navigation commune.
export default function InventoryPage() {
  return (
    <WorkspaceShell activeSection="inventory">
      <InventoryContent />
    </WorkspaceShell>
  );
}
