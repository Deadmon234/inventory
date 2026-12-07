"use client";

import { useEffect, useRef } from "react";
import type { EquipmentDetails } from "./equipment-form-dialog";

const operatingStatusLabels: Record<string, string> = {
  FUNCTIONAL: "Fonctionnel",
  DEFECTIVE: "Défectueux",
  MAINTENANCE: "En maintenance",
  OUT_OF_SERVICE: "Hors service",
};

const administrativeStatusLabels: Record<string, string> = {
  ACTIVE: "Actif",
  RESERVED: "Réservé",
  ARCHIVED: "Archivé",
};

// Formate les dates nullable de la fiche en français.
function formatDate(value: string | null | undefined): string {
  if (!value) return "Non renseignée";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Non renseignée"
    : new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(date);
}

// Remplace les valeurs absentes par une mention uniforme.
function formatValue(value: string | number | null | undefined): string {
  return value === null || value === undefined || value === ""
    ? "Non renseigné"
    : String(value);
}

// Affiche les informations de l’équipement sans autoriser leur modification.
export function EquipmentDetailsDialog({
  equipment,
  onClose,
}: {
  equipment: EquipmentDetails;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Ouvre la boîte native à l’affichage et la ferme au démontage.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  // Prépare une liste unique des caractéristiques générales à afficher.
  const fields: [string, string][] = [
    ["Code inventaire", equipment.code],
    ["Catégorie", equipment.category.name],
    ["Marque", formatValue(equipment.brand)],
    ["Modèle", formatValue(equipment.model)],
    ["Numéro de série", formatValue(equipment.serialNumber)],
    [
      "État opérationnel",
      operatingStatusLabels[equipment.operatingStatus] ??
        equipment.operatingStatus,
    ],
    [
      "Statut administratif",
      administrativeStatusLabels[equipment.administrativeStatus] ??
        equipment.administrativeStatus,
    ],
    ["Département", equipment.department?.name ?? "Non renseigné"],
    ["Emplacement", equipment.location?.name ?? "Non renseigné"],
    ["Date d’acquisition", formatDate(equipment.acquisitionDate)],
    ["Propriétaire", formatValue(equipment.owner)],
    ["Prix d’acquisition", formatValue(equipment.acquisitionPrice)],
    [
      "Garantie (mois)",
      equipment.warrantyMonths === null
        ? "Non renseignée"
        : String(equipment.warrantyMonths),
    ],
    ["Dernière vérification", formatDate(equipment.lastVerifiedAt)],
  ];

  return (
    <dialog
      aria-labelledby="equipment-details-title"
      className="inventory-dialog"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      ref={dialogRef}
    >
      <div className="inventory-dialog-form">
        {/* Identité de l’équipement et fermeture du dialogue. */}
        <header className="inventory-dialog-header">
          <div>
            <span className="eyebrow">FICHE DU PATRIMOINE</span>
            <h2 id="equipment-details-title">{equipment.name}</h2>
            <p className="detail-identity">
              <span>{equipment.code}</span>
              <span>{equipment.category.name}</span>
            </p>
          </div>
          <button
            type="button"
            className="inventory-dialog-close"
            onClick={onClose}
            aria-label="Fermer les détails"
          >
            ×
          </button>
        </header>
        {/* Description, caractéristiques normalisées et commentaire de suivi. */}
        <div className="inventory-dialog-body equipment-details-body">
          <section className="equipment-details-description">
            <h3>Description</h3>
            <p>{equipment.description || "Aucune description renseignée."}</p>
          </section>
          <div className="equipment-details-grid">
            {fields.map(([label, value]) => (
              <div className="equipment-detail-item" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
          <section className="equipment-details-description">
            <h3>Caractéristiques supplémentaires</h3>
            {equipment.characteristics.length === 0 ? (
              <p>Aucune caractéristique ajoutée.</p>
            ) : (
              <div className="equipment-characteristics-grid">
                {equipment.characteristics.map((characteristic) => (
                  <div
                    className="equipment-detail-item"
                    key={characteristic.id}
                  >
                    <span>{characteristic.name}</span>
                    <strong>{characteristic.value}</strong>
                  </div>
                ))}
              </div>
            )}
          </section>
          <section className="equipment-details-description">
            <h3>Commentaire de suivi</h3>
            <p>{equipment.comment || "Aucun commentaire."}</p>
          </section>
        </div>
        <footer className="inventory-dialog-footer">
          <button
            type="button"
            className="inventory-dialog-cancel"
            onClick={onClose}
          >
            Fermer
          </button>
        </footer>
      </div>
    </dialog>
  );
}
