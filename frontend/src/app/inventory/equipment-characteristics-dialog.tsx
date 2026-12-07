"use client";

import { useEffect, useRef, useState } from "react";
import type {
  EquipmentCharacteristicInput,
  EquipmentDetails,
} from "./equipment-form-dialog";

type EquipmentCharacteristicsDialogProps = {
  equipment: Pick<EquipmentDetails, "code" | "name">;
  characteristics: EquipmentCharacteristicInput[];
  pending: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (characteristics: EquipmentCharacteristicInput[]) => Promise<void>;
};

// Permet de saisir ou de remplacer les spécifications propres à l’équipement.
export function EquipmentCharacteristicsDialog({
  equipment,
  characteristics,
  pending,
  error,
  onClose,
  onSubmit,
}: EquipmentCharacteristicsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState(
    characteristics.map(({ name, value }) => ({ name, value })),
  );

  // Ouvre la boîte native et la ferme lorsqu’elle est démontée.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  // Empêche de fermer le formulaire pendant l’enregistrement.
  function close() {
    if (!pending) onClose();
  }

  // Met à jour une seule paire nom-valeur.
  function updateField(
    index: number,
    key: keyof (typeof values)[number],
    value: string,
  ) {
    setValues((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [key]: value } : item,
      ),
    );
  }

  return (
    <dialog
      aria-labelledby="equipment-characteristics-title"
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
            <span className="eyebrow">FICHE DU PATRIMOINE</span>
            <h2 id="equipment-characteristics-title">
              Caractéristiques de {equipment.name}
            </h2>
            <p>
              {equipment.code} · Ajoutez les spécifications propres à cet
              équipement, par exemple la mémoire ou le stockage.
            </p>
          </div>
          <button
            aria-label="Fermer les caractéristiques"
            className="inventory-dialog-close"
            disabled={pending}
            onClick={close}
            type="button"
          >
            ×
          </button>
        </header>

        <div className="inventory-dialog-body equipment-characteristics-editor">
          {values.length === 0 && (
            <p className="inventory-form-message">
              Aucune caractéristique n’est ajoutée. Vous pouvez enregistrer une
              liste vide pour effacer les caractéristiques existantes.
            </p>
          )}
          {values.map((item, index) => (
            <div className="equipment-characteristic-editor-row" key={index}>
              <label className="inventory-form-field">
                <span>Caractéristique *</span>
                <input
                  maxLength={100}
                  onChange={(event) =>
                    updateField(index, "name", event.target.value)
                  }
                  placeholder="Ex. Mémoire vive"
                  required
                  value={item.name}
                />
              </label>
              <label className="inventory-form-field">
                <span>Valeur *</span>
                <input
                  maxLength={1000}
                  onChange={(event) =>
                    updateField(index, "value", event.target.value)
                  }
                  placeholder="Ex. 16 Go"
                  required
                  value={item.value}
                />
              </label>
              <button
                aria-label={`Supprimer la caractéristique ${index + 1}`}
                className="inventory-dialog-cancel equipment-characteristic-remove"
                disabled={pending}
                onClick={() =>
                  setValues((current) =>
                    current.filter((_, itemIndex) => itemIndex !== index),
                  )
                }
                type="button"
              >
                Supprimer
              </button>
            </div>
          ))}
          <button
            className="inventory-dialog-cancel equipment-characteristic-add"
            disabled={pending || values.length >= 30}
            onClick={() =>
              setValues((current) => [...current, { name: "", value: "" }])
            }
            type="button"
          >
            Ajouter une caractéristique
          </button>
        </div>

        {error && (
          <p className="inventory-dialog-error" role="alert">
            {error}
          </p>
        )}

        <footer className="inventory-dialog-footer">
          <button
            className="inventory-dialog-cancel"
            disabled={pending}
            onClick={close}
            type="button"
          >
            Annuler
          </button>
          <button className="primary-button" disabled={pending} type="submit">
            {pending ? "Enregistrement…" : "Enregistrer les caractéristiques"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
