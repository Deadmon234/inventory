"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  TrashRowAction,
  TrashSelectionActions,
  type TrashType,
} from "@/components/trash-actions";
import {
  getAccessToken,
  getServerAccessToken,
  getServerSessionUser,
  getSessionUser,
  requestApi,
  subscribeToSession,
} from "@/lib/api";

type TrashItem = {
  id: string;
  type: TrashType;
  label: string;
  details: string;
  deletedAt: string;
};

type TrashResponse = {
  types: { id: TrashType; label: string }[];
  items: TrashItem[];
};

// Formate la date de suppression pour l’affichage localisé.
function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("fr-FR", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

// Charge les éléments supprimés et propose restauration ou suppression définitive.
export default function TrashContent() {
  const token = useSyncExternalStore(
    subscribeToSession,
    getAccessToken,
    getServerAccessToken,
  );
  const user = useSyncExternalStore(
    subscribeToSession,
    getSessionUser,
    getServerSessionUser,
  );
  const [data, setData] = useState<TrashResponse | null>(null);
  const [typeFilter, setTypeFilter] = useState<TrashType | "ALL">("ALL");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);

  // Recharge la corbeille à chaque connexion ou demande d’actualisation.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    requestApi<TrashResponse>("/api/trash")
      .then((result) => {
        if (!result) throw new Error("L’API n’a pas renvoyé la corbeille.");
        if (!cancelled) {
          setData(result);
          setError(null);
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Impossible de charger la corbeille.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, refreshVersion]);

  // La corbeille exige une session; les visiteurs sont renvoyés à la connexion.
  if (!user) {
    return (
      <div className="dashboard-content management-page">
        <section className="welcome-row">
          <div>
            <div className="eyebrow">GESTION DES DONNÉES</div>
            <h1>Corbeille</h1>
            <p>Connectez-vous pour consulter les éléments supprimés.</p>
          </div>
          <Link className="primary-button" href="/login">
            Se connecter
          </Link>
        </section>
      </div>
    );
  }

  const visibleItems =
    data?.items.filter(
      (item) => typeFilter === "ALL" || item.type === typeFilter,
    ) ?? [];
  const selectableItems = typeFilter === "ALL" ? [] : visibleItems;
  const visibleSelectedIds = selectedIds.filter((id) =>
    selectableItems.some((item) => item.id === id),
  );
  const allSelected =
    selectableItems.length > 0 &&
    selectableItems.every((item) => visibleSelectedIds.includes(item.id));

  // Relance le chargement après une action ou une demande manuelle.
  function reload() {
    setLoading(true);
    setRefreshVersion((version) => version + 1);
  }

  // Synchronise la case « tout sélectionner » avec les éléments visibles.
  function toggleAll(checked: boolean) {
    setSelectedIds(
      checked ? selectableItems.map((item) => item.id) : [],
    );
  }

  return (
    <div className="dashboard-content management-page">
      {/* Titre de la corbeille et rappel des actions disponibles. */}
      <section className="welcome-row">
        <div>
          <div className="eyebrow">GESTION DES DONNÉES</div>
          <h1>Corbeille</h1>
          <p>
            Restaurez les éléments ou, en tant qu’administrateur, supprimez-les
            définitivement.
          </p>
        </div>
      </section>

      {error && (
        <div className="inventory-error" role="alert">
          {error}
        </div>
      )}

      <section className="panel management-panel">
        <div className="inventory-panel-heading">
          <div>
            <h2>Éléments supprimés</h2>
            <p>{visibleItems.length} élément(s)</p>
          </div>
          <span className="inventory-api-label">
            <span className="demo-dot" />
            API · données réelles
          </span>
        </div>
        {/* Filtre par type et actualisation des éléments supprimés. */}
        <div className="inventory-toolbar">
          <label className="inventory-select-wrap">
            <span className="sr-only">Filtrer par type</span>
            <select
              value={typeFilter}
              onChange={(event) => {
                setTypeFilter(event.target.value as TrashType | "ALL");
                setSelectedIds([]);
              }}
              aria-label="Filtrer par type"
            >
              <option value="ALL">Tous les types</option>
              {data?.types.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.label}
                </option>
              ))}
            </select>
          </label>
          <button
            className="reset-filter-button"
            type="button"
            onClick={reload}
            disabled={loading}
          >
            Actualiser
          </button>
        </div>
        {typeFilter !== "ALL" && visibleSelectedIds.length > 0 && (
          <TrashSelectionActions
            type={typeFilter}
            actionOptions={
              user.role === "ADMIN"
                ? ["restore", "permanent"]
                : ["restore"]
            }
            selectedIds={visibleSelectedIds}
            onSelectionChange={setSelectedIds}
            onComplete={reload}
            disabled={loading}
          />
        )}
        {/* Le tableau affiche les détails et les actions autorisées par rôle. */}
        <div className="table-scroll">
          <table className="equipment-table inventory-table trash-table">
            <thead>
              <tr>
                {typeFilter !== "ALL" && (
                  <th scope="col" className="inventory-selection-column">
                    <input
                      type="checkbox"
                      aria-label="Sélectionner tous les éléments affichés"
                      checked={allSelected}
                      disabled={loading || selectableItems.length === 0}
                      onChange={(event) => toggleAll(event.target.checked)}
                    />
                  </th>
                )}
                <th scope="col">ÉLÉMENT</th>
                <th scope="col">TYPE</th>
                <th scope="col">DÉTAILS</th>
                <th scope="col">MIS À LA CORBEILLE</th>
                <th scope="col">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {visibleItems.map((item) => (
                <tr
                  key={`${item.type}-${item.id}`}
                  className={
                    visibleSelectedIds.includes(item.id)
                      ? "inventory-selected-row"
                      : undefined
                  }
                >
                  {typeFilter !== "ALL" && (
                    <td className="inventory-selection-column">
                      <input
                        type="checkbox"
                        aria-label={`Sélectionner ${item.label}`}
                        checked={visibleSelectedIds.includes(item.id)}
                        disabled={loading}
                        onChange={(event) =>
                          setSelectedIds((ids) =>
                            event.target.checked
                              ? [...ids, item.id]
                              : ids.filter((id) => id !== item.id),
                          )
                        }
                      />
                    </td>
                  )}
                  <td>
                    <strong>{item.label}</strong>
                  </td>
                  <td>{data?.types.find((type) => type.id === item.type)?.label}</td>
                  <td className="trash-details">{item.details}</td>
                  <td className="inventory-last-checked">
                    {formatDate(item.deletedAt)}
                  </td>
                  <td>
                    <div className="reference-actions">
                      <TrashRowAction
                        action="restore"
                        type={item.type}
                        id={item.id}
                        onComplete={reload}
                      />
                      {user.role === "ADMIN" && (
                        <TrashRowAction
                          action="permanent"
                          type={item.type}
                          id={item.id}
                          onComplete={reload}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {loading && (
                <tr>
                  <td
                    className="inventory-empty"
                    colSpan={typeFilter === "ALL" ? 5 : 6}
                  >
                    Chargement…
                  </td>
                </tr>
              )}
              {!loading && visibleItems.length === 0 && (
                <tr>
                  <td
                    className="inventory-empty"
                    colSpan={typeFilter === "ALL" ? 5 : 6}
                  >
                    Aucun élément dans cette corbeille.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
