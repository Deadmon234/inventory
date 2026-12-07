"use client";

import { useEffect, useRef, useState } from "react";

export type EquipmentOperatingStatus =
  | "FUNCTIONAL"
  | "DEFECTIVE"
  | "MAINTENANCE"
  | "OUT_OF_SERVICE";

export type EquipmentReference = {
  id: string;
  name: string;
};

export type EquipmentCharacteristic = {
  id: string;
  name: string;
  value: string;
};

export type EquipmentCharacteristicInput = Pick<
  EquipmentCharacteristic,
  "name" | "value"
>;

export type EquipmentFormValues = {
  code: string;
  name: string;
  categoryId: string;
  brand: string;
  model: string;
  serialNumber: string;
  description: string;
  acquisitionDate: string;
  owner: string;
  acquisitionPrice: string;
  warrantyMonths: string;
  operatingStatus: EquipmentOperatingStatus;
  departmentId: string;
  locationId: string;
  comment: string;
};

export type EquipmentDetails = {
  id: string;
  code: string;
  name: string;
  categoryId: string;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  description: string | null;
  acquisitionDate: string | null;
  owner: string | null;
  acquisitionPrice: number | string | null;
  warrantyMonths: number | null;
  operatingStatus: EquipmentOperatingStatus;
  administrativeStatus: "ACTIVE" | "RESERVED" | "ARCHIVED";
  departmentId: string | null;
  locationId: string | null;
  lastVerifiedAt: string | null;
  comment: string | null;
  characteristics: EquipmentCharacteristic[];
  category: EquipmentReference;
  department: EquipmentReference | null;
  location: EquipmentReference | null;
};

// Valeurs par défaut du formulaire de création.
export const EMPTY_EQUIPMENT_FORM: EquipmentFormValues = {
  code: "",
  name: "",
  categoryId: "",
  brand: "",
  model: "",
  serialNumber: "",
  description: "",
  acquisitionDate: "",
  owner: "",
  acquisitionPrice: "",
  warrantyMonths: "",
  operatingStatus: "FUNCTIONAL",
  departmentId: "",
  locationId: "",
  comment: "",
};

// Convertit les valeurs nullables de l’API en chaînes modifiables par le formulaire.
export function toEquipmentFormValues(
  equipment: EquipmentDetails,
): EquipmentFormValues {
  return {
    code: equipment.code,
    name: equipment.name,
    categoryId: equipment.categoryId,
    brand: equipment.brand ?? "",
    model: equipment.model ?? "",
    serialNumber: equipment.serialNumber ?? "",
    description: equipment.description ?? "",
    acquisitionDate: equipment.acquisitionDate?.slice(0, 10) ?? "",
    owner: equipment.owner ?? "",
    acquisitionPrice:
      equipment.acquisitionPrice === null
        ? ""
        : String(equipment.acquisitionPrice),
    warrantyMonths:
      equipment.warrantyMonths === null
        ? ""
        : String(equipment.warrantyMonths),
    operatingStatus: equipment.operatingStatus,
    departmentId: equipment.departmentId ?? "",
    locationId: equipment.locationId ?? "",
    comment: equipment.comment ?? "",
  };
}

type EquipmentFormDialogProps = {
  mode: "create" | "edit";
  initialValues: EquipmentFormValues;
  categories: EquipmentReference[];
  departments: EquipmentReference[];
  locations: EquipmentReference[];
  pending: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (values: EquipmentFormValues) => Promise<void>;
};

const operatingStatusLabels: Record<EquipmentOperatingStatus, string> = {
  FUNCTIONAL: "Fonctionnel",
  DEFECTIVE: "Défectueux",
  MAINTENANCE: "En maintenance",
  OUT_OF_SERVICE: "Hors service",
};

// Formulaire partagé entre la création et la modification d’un équipement.
export function EquipmentFormDialog({
  mode,
  initialValues,
  categories,
  departments,
  locations,
  pending,
  error,
  onClose,
  onSubmit,
}: EquipmentFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState(initialValues);

  // Ouvre la boîte de dialogue native et la ferme lorsqu’elle est démontée.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  // Met à jour un champ tout en conservant les autres valeurs saisies.
  function updateField<K extends keyof EquipmentFormValues>(
    key: K,
    value: EquipmentFormValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  // Empêche la fermeture pendant qu’une sauvegarde est en cours.
  function close() {
    if (!pending) {
      onClose();
    }
  }

  return (
    <dialog
      aria-labelledby="equipment-form-title"
      className="inventory-dialog"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      ref={dialogRef}
    >
      <form
        className="inventory-dialog-form"
        onSubmit={(event) => {
          event.preventDefault();
          void onSubmit(values);
        }}
      >
        <header className="inventory-dialog-header">
          <div>
            <span className="eyebrow">GESTION DU PATRIMOINE</span>
            <h2 id="equipment-form-title">
              {mode === "create"
                ? "Ajouter un équipement"
                : "Modifier l’équipement"}
            </h2>
            <p>
              Renseignez les informations principales et les données de suivi.
            </p>
          </div>
          <button
            aria-label="Fermer le formulaire"
            className="inventory-dialog-close"
            disabled={pending}
            onClick={close}
            type="button"
          >
            ×
          </button>
        </header>

        {/* Champs d’identité, de classement et de suivi de l’équipement. */}
        <div className="inventory-dialog-body">
          <label className="inventory-form-field">
            <span>Code inventaire{mode === "edit" ? " *" : ""}</span>
            <input
              autoComplete="off"
              maxLength={50}
              onChange={(event) => updateField("code", event.target.value)}
              placeholder={
                mode === "create" ? "Généré par la plateforme" : undefined
              }
              readOnly={mode === "create"}
              required={mode === "edit"}
              value={mode === "create" ? "" : values.code}
            />
            {mode === "create" && (
              <small>Attribué automatiquement à la création.</small>
            )}
          </label>
          <label className="inventory-form-field">
            <span>Nom de l’équipement *</span>
            <input
              maxLength={255}
              onChange={(event) => updateField("name", event.target.value)}
              required
              value={values.name}
            />
          </label>
          <label className="inventory-form-field">
            <span>Catégorie *</span>
            <select
              onChange={(event) => updateField("categoryId", event.target.value)}
              required
              value={values.categoryId}
            >
              <option value="">Sélectionner une catégorie</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label className="inventory-form-field">
            <span>État opérationnel</span>
            <select
              onChange={(event) =>
                updateField(
                  "operatingStatus",
                  event.target.value as EquipmentOperatingStatus,
                )
              }
              value={values.operatingStatus}
            >
              {Object.entries(operatingStatusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="inventory-form-field">
            <span>Marque</span>
            <input
              maxLength={150}
              onChange={(event) => updateField("brand", event.target.value)}
              value={values.brand}
            />
          </label>
          <label className="inventory-form-field">
            <span>Modèle</span>
            <input
              maxLength={150}
              onChange={(event) => updateField("model", event.target.value)}
              value={values.model}
            />
          </label>
          <label className="inventory-form-field">
            <span>Numéro de série</span>
            <input
              maxLength={150}
              onChange={(event) =>
                updateField("serialNumber", event.target.value)
              }
              value={values.serialNumber}
            />
          </label>
          <label className="inventory-form-field">
            <span>Emplacement</span>
            <select
              onChange={(event) => updateField("locationId", event.target.value)}
              value={values.locationId}
            >
              <option value="">Aucun emplacement</option>
              {locations.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.name}
                </option>
              ))}
            </select>
          </label>
          <label className="inventory-form-field">
            <span>Département</span>
            <select
              onChange={(event) =>
                updateField("departmentId", event.target.value)
              }
              value={values.departmentId}
            >
              <option value="">Aucun département</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </select>
          </label>
          <label className="inventory-form-field">
            <span>Date d’acquisition</span>
            <input
              onChange={(event) =>
                updateField("acquisitionDate", event.target.value)
              }
              type="date"
              value={values.acquisitionDate}
            />
          </label>
          <label className="inventory-form-field">
            <span>Propriétaire</span>
            <input
              maxLength={255}
              onChange={(event) => updateField("owner", event.target.value)}
              value={values.owner}
            />
          </label>
          <label className="inventory-form-field">
            <span>Prix d’acquisition</span>
            <input
              min="0"
              onChange={(event) =>
                updateField("acquisitionPrice", event.target.value)
              }
              step="0.01"
              type="number"
              value={values.acquisitionPrice}
            />
          </label>
          <label className="inventory-form-field">
            <span>Garantie (mois)</span>
            <input
              min="0"
              onChange={(event) =>
                updateField("warrantyMonths", event.target.value)
              }
              step="1"
              type="number"
              value={values.warrantyMonths}
            />
          </label>
          <label className="inventory-form-field inventory-form-field-wide">
            <span>Description</span>
            <textarea
              maxLength={5000}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
              rows={3}
              value={values.description}
            />
          </label>
          <label className="inventory-form-field inventory-form-field-wide">
            <span>Commentaire de suivi</span>
            <textarea
              maxLength={5000}
              onChange={(event) => updateField("comment", event.target.value)}
              rows={2}
              value={values.comment}
            />
          </label>
        </div>

        {categories.length === 0 && (
          <p className="inventory-form-message" role="status">
            Aucune catégorie active n’est disponible. Activez une catégorie
            avant d’enregistrer un équipement.
          </p>
        )}
        {error && (
          <p className="inventory-dialog-error" role="alert">
            {error}
          </p>
        )}

        {/* Affiche les erreurs et bloque l’enregistrement sans catégorie active. */}
        <footer className="inventory-dialog-footer">
          <button
            className="inventory-dialog-cancel"
            disabled={pending}
            onClick={close}
            type="button"
          >
            Annuler
          </button>
          <button
            className="primary-button"
            disabled={pending || categories.length === 0}
            type="submit"
          >
            {pending
              ? "Enregistrement…"
              : mode === "create"
                ? "Créer l’équipement"
                : "Enregistrer"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}

type EquipmentStatusDialogProps = {
  action: "archive" | "unarchive";
  equipment: { code: string; name: string };
  pending: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => Promise<void>;
};

// Demande confirmation avant d’archiver ou de restaurer un équipement.
export function EquipmentStatusDialog({
  action,
  equipment,
  pending,
  error,
  onClose,
  onConfirm,
}: EquipmentStatusDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Maintient la boîte de confirmation native ouverte tant qu’elle est montée.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  // Empêche l’annulation de la boîte pendant l’exécution de l’action.
  function close() {
    if (!pending) {
      onClose();
    }
  }

  return (
    <dialog
      aria-labelledby="equipment-status-title"
      className="inventory-dialog inventory-confirm-dialog"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
      ref={dialogRef}
    >
      <div className="inventory-confirm-content">
        <span
          className={`inventory-confirm-mark${action === "unarchive" ? " inventory-confirm-mark-restore" : ""}`}
          aria-hidden="true"
        >
          {action === "archive" ? "!" : "✓"}
        </span>
        <h2 id="equipment-status-title">
          {action === "archive"
            ? "Archiver cet équipement ?"
            : "Désarchiver cet équipement ?"}
        </h2>
        <p>
          <strong>{equipment.name}</strong> ({equipment.code}){" "}
          {action === "archive"
            ? "ne sera plus visible dans l’inventaire actif. Son historique est conservé."
            : "sera de nouveau visible dans l’inventaire actif."}
        </p>
        {error && (
          <p className="inventory-dialog-error" role="alert">
            {error}
          </p>
        )}
        <div className="inventory-dialog-footer">
          <button
            className="inventory-dialog-cancel"
            disabled={pending}
            onClick={close}
            type="button"
          >
            Annuler
          </button>
          <button
            className={
              action === "archive"
                ? "inventory-danger-button"
                : "primary-button"
            }
            disabled={pending}
            onClick={() => void onConfirm()}
            type="button"
          >
            {pending
              ? action === "archive"
                ? "Archivage…"
                : "Restauration…"
              : action === "archive"
                ? "Archiver"
                : "Désarchiver"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
