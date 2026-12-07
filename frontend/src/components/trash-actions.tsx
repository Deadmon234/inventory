"use client";

import { useId, useState } from "react";
import { ModalDialog } from "@/components/modal-dialog";
import { requestApi } from "@/lib/api";

export type TrashType =
  | "EQUIPMENT"
  | "ASSIGNMENT"
  | "INCIDENT"
  | "MAINTENANCE"
  | "USER"
  | "CATEGORY"
  | "DEPARTMENT"
  | "LOCATION"
  | "EMPLOYEE";

const typeLabels: Record<TrashType, string> = {
  EQUIPMENT: "équipement",
  ASSIGNMENT: "affectation",
  INCIDENT: "incident",
  MAINTENANCE: "intervention",
  USER: "utilisateur",
  CATEGORY: "catégorie",
  DEPARTMENT: "département",
  LOCATION: "emplacement",
  EMPLOYEE: "employé",
};

function errorMessage(cause: unknown): string {
  return cause instanceof Error
    ? cause.message
    : "L’action n’a pas pu être effectuée.";
}

function TrashConfirmation({
  action,
  titleId,
  count,
  label,
  pending,
  error,
  onClose,
  onConfirm,
}: {
  action: "trash" | "restore" | "permanent";
  titleId: string;
  count: number;
  label: string;
  pending: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const isPermanent = action === "permanent";
  const title =
    action === "restore"
      ? "Restaurer la sélection ?"
      : isPermanent
        ? "Supprimer définitivement ?"
        : "Mettre à la corbeille ?";
  return (
    <ModalDialog
      labelledBy={titleId}
      className="inventory-dialog inventory-confirm-dialog"
      onClose={() => {
        if (!pending) onClose();
      }}
    >
      <div className="inventory-confirm-content">
        <div className="inventory-confirm-mark">!</div>
        <h2 id={titleId}>{title}</h2>
        <p>
          {isPermanent
            ? `${count} ${label}${count > 1 ? "s" : ""} seront supprimé${count > 1 ? "s" : ""} définitivement. Cette action est irréversible.`
            : action === "restore"
              ? `${count} ${label}${count > 1 ? "s" : ""} seront restauré${count > 1 ? "s" : ""} dans la plateforme.`
              : `${count} ${label}${count > 1 ? "s" : ""} ${count === 1 ? "sera retiré" : "seront retirés"} des listes actives. Vous pourrez les restaurer depuis la corbeille.`}
        </p>
        {error && (
          <div className="inventory-dialog-error" role="alert">
            {error}
          </div>
        )}
        <footer className="inventory-dialog-footer">
          <button
            type="button"
            className="inventory-dialog-cancel"
            disabled={pending}
            onClick={onClose}
          >
            Annuler
          </button>
          <button
            type="button"
            className={
              action === "restore"
                ? "inventory-confirm-button"
                : "inventory-danger-button"
            }
            disabled={pending}
            onClick={onConfirm}
          >
            {pending
              ? "Traitement…"
              : action === "restore"
                ? "Restaurer"
                : isPermanent
                  ? "Supprimer définitivement"
                  : "Confirmer"}
          </button>
        </footer>
      </div>
    </ModalDialog>
  );
}

export function TrashRowAction({
  action = "trash",
  type,
  id,
  onComplete,
}: {
  action?: "trash" | "restore" | "permanent";
  type: TrashType;
  id: string;
  onComplete: () => void;
}) {
  const titleId = `trash-row-confirm-${useId()}`;
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setPending(true);
    setError(null);
    try {
      if (action === "restore") {
        await requestApi(`/api/trash/${type}/${id}/restore`, {
          method: "PATCH",
        });
      } else {
        await requestApi(
          `/api/trash/${type}/${id}${action === "permanent" ? "/permanent" : ""}`,
          { method: "DELETE" },
        );
      }
      setOpen(false);
      onComplete();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button
        className="trash-row-action"
        type="button"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        disabled={pending}
      >
        {action === "restore"
          ? "Restaurer"
          : action === "permanent"
            ? "Supprimer définitivement"
            : "Supprimer"}
      </button>
      {open && (
        <TrashConfirmation
          action={action}
          titleId={titleId}
          count={1}
          label={typeLabels[type]}
          pending={pending}
          error={error}
          onClose={() => setOpen(false)}
          onConfirm={() => void confirm()}
        />
      )}
    </>
  );
}

export function TrashSelectionActions({
  action = "trash",
  actionOptions,
  type,
  selectedIds,
  onSelectionChange,
  onComplete,
  disabled = false,
}: {
  action?: "trash" | "restore" | "permanent";
  actionOptions?: ("trash" | "restore" | "permanent")[];
  type: TrashType;
  selectedIds: string[];
  onSelectionChange: (ids: string[]) => void;
  onComplete: (ids: string[]) => void;
  disabled?: boolean;
}) {
  const titleId = `trash-bulk-confirm-${useId()}`;
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedAction, setSelectedAction] = useState(
    actionOptions?.[0] ?? action,
  );
  const currentAction = actionOptions?.includes(selectedAction)
    ? selectedAction
    : (actionOptions?.[0] ?? action);

  async function confirm() {
    setPending(true);
    setError(null);
    setNotice(null);
    const results = await Promise.allSettled(
      selectedIds.map((id) => {
        if (currentAction === "restore") {
          return requestApi(`/api/trash/${type}/${id}/restore`, {
            method: "PATCH",
          });
        }
        return requestApi(
          `/api/trash/${type}/${id}${currentAction === "permanent" ? "/permanent" : ""}`,
          { method: "DELETE" },
        );
      }),
    );
    const succeededIds: string[] = [];
    const failures: string[] = [];
    results.forEach((result, index) => {
      if (result.status === "fulfilled") {
        const id = selectedIds[index];
        if (id) succeededIds.push(id);
      } else {
        failures.push(errorMessage(result.reason));
      }
    });

    if (succeededIds.length > 0) {
      onComplete(succeededIds);
      onSelectionChange(selectedIds.filter((id) => !succeededIds.includes(id)));
    }
    if (failures.length > 0) {
      setError(
        `${succeededIds.length} réussite(s), ${failures.length} échec(s) : ${[
          ...new Set(failures),
        ].join("; ")}`,
      );
    } else {
      setNotice(
        currentAction === "restore"
          ? `${succeededIds.length} élément${succeededIds.length > 1 ? "s" : ""} restauré${succeededIds.length > 1 ? "s" : ""}.`
          : currentAction === "permanent"
            ? `${succeededIds.length} élément${succeededIds.length > 1 ? "s" : ""} supprimé${succeededIds.length > 1 ? "s" : ""} définitivement.`
            : `${succeededIds.length} élément${succeededIds.length > 1 ? "s" : ""} placé${succeededIds.length > 1 ? "s" : ""} dans la corbeille.`,
      );
      onSelectionChange([]);
      setOpen(false);
    }
    setPending(false);
  }

  return (
    <div className="table-selection-actions">
      <span>
        {selectedIds.length} sélectionné{selectedIds.length === 1 ? "" : "s"}
      </span>
      {actionOptions && actionOptions.length > 1 && (
        <label className="inventory-select-wrap">
          <span className="sr-only">Action à appliquer à la sélection</span>
          <select
            aria-label="Action à appliquer à la sélection"
            value={currentAction}
            disabled={pending}
            onChange={(event) =>
              setSelectedAction(
                event.target.value as "trash" | "restore" | "permanent",
              )
            }
          >
            {actionOptions.map((option) => (
              <option key={option} value={option}>
                {option === "restore"
                  ? "Restaurer"
                  : option === "permanent"
                    ? "Supprimer définitivement"
                    : "Mettre à la corbeille"}
              </option>
            ))}
          </select>
        </label>
      )}
      <button
        className={
          currentAction === "restore"
            ? "inventory-confirm-button"
            : "inventory-danger-button"
        }
        type="button"
        disabled={disabled || pending || selectedIds.length === 0}
        onClick={() => {
          setError(null);
          setNotice(null);
          setOpen(true);
        }}
      >
        {currentAction === "restore"
          ? "Restaurer la sélection"
          : currentAction === "permanent"
            ? "Supprimer définitivement"
            : "Mettre à la corbeille"}
      </button>
      <button
        className="inventory-bulk-clear"
        type="button"
        disabled={disabled || pending || selectedIds.length === 0}
        onClick={() => onSelectionChange([])}
      >
        Effacer la sélection
      </button>
      {notice && (
        <span className="trash-action-notice" role="status">
          {notice}
        </span>
      )}
      {error && (
        <span className="trash-action-error" role="alert">
          {error}
        </span>
      )}
      {open && (
        <TrashConfirmation
          action={currentAction}
          titleId={titleId}
          count={selectedIds.length}
          label={typeLabels[type]}
          pending={pending}
          error={error}
          onClose={() => setOpen(false)}
          onConfirm={() => void confirm()}
        />
      )}
    </div>
  );
}
