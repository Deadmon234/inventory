"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Icon } from "@/components/icon";
import {
  TrashRowAction,
  TrashSelectionActions,
} from "@/components/trash-actions";
import {
  ApiError,
  clearSession,
  getAccessToken,
  getServerAccessToken,
  requestApi,
  subscribeToSession,
} from "@/lib/api";

type DashboardEquipment = {
  id: string;
  code: string;
  name: string;
  brand: string | null;
  model: string | null;
  operatingStatus: string;
  category: { name: string };
  location: { name: string } | null;
  hasActiveAssignment: boolean;
};

type DashboardActivity = {
  id: string;
  kind: "AFFECTATION" | "INCIDENT" | "MAINTENANCE";
  title: string;
  description: string;
  occurredAt: string;
};

type DashboardSummary = {
  equipmentCount: number;
  availableCount: number;
  assignedCount: number;
  maintenanceCount: number;
  defectiveCount: number;
  openIncidentCount: number;
  overdueMaintenanceCount: number;
  unreadNotificationCount: number;
  recentEquipments: DashboardEquipment[];
  recentActivities: DashboardActivity[];
};

// Convertit les statuts techniques en libellés et couleurs d’interface.
const equipmentStatuses: Record<string, { label: string; tone: string }> = {
  FUNCTIONAL: { label: "Disponible", tone: "green" },
  DEFECTIVE: { label: "Défectueux", tone: "orange" },
  MAINTENANCE: { label: "Maintenance", tone: "orange" },
  OUT_OF_SERVICE: { label: "Hors service", tone: "red" },
};

const numberFormat = new Intl.NumberFormat("fr-FR");

// Formate l’horodatage des événements récents.
function formatDate(value: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

// Charge les indicateurs, l’activité récente et les équipements du tableau de bord.
export default function DashboardContent() {
  const token = useSyncExternalStore(
    subscribeToSession,
    getAccessToken,
    getServerAccessToken,
  );
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Rafraîchit les données à la connexion et après une restauration/suppression.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    requestApi<DashboardSummary>("/api/dashboard/summary")
      .then((result) => {
        if (!result) throw new Error("L’API n’a pas renvoyé le tableau de bord.");
        if (!cancelled) setSummary(result);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        if (cause instanceof ApiError && cause.status === 401) {
          clearSession();
        }
        setError(
          cause instanceof Error
            ? cause.message
            : "Impossible de charger le tableau de bord.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [refreshVersion, token]);

  // Construit le graphique circulaire à partir de la répartition des statuts.
  const chartBackground = useMemo(() => {
    if (!summary) return "#edf0ed";
    const values = [
      summary.availableCount,
      summary.assignedCount,
      summary.maintenanceCount,
      summary.defectiveCount,
    ];
    const sum = values.reduce((total, value) => total + value, 0);
    if (sum === 0) return "#edf0ed";
    const colors = ["#176f4e", "#9db73d", "#efb84b", "#e07a5f"];
    let accumulated = 0;
    const stops = values.map((value, index) => {
      const start = (accumulated / sum) * 100;
      accumulated += value;
      const end = (accumulated / sum) * 100;
      return `${colors[index]} ${start}% ${end}%`;
    });
    return `conic-gradient(${stops.join(", ")})`;
  }, [summary]);

  // Prépare les cartes synthétiques sans répéter la mise en forme dans le JSX.
  const metrics = summary
    ? [
        {
          label: "Équipements actifs",
          value: summary.equipmentCount,
          note: "dans l’inventaire",
          icon: "box" as const,
          tone: "green",
        },
        {
          label: "Disponibles",
          value: summary.availableCount,
          note: "fonctionnels, non affectés",
          icon: "assignment" as const,
          tone: "lime",
        },
        {
          label: "En affectation",
          value: summary.assignedCount,
          note: "affectations actives",
          icon: "users" as const,
          tone: "blue",
        },
        {
          label: "Incidents ouverts",
          value: summary.openIncidentCount,
          note: "à suivre",
          icon: "warning" as const,
          tone: "orange",
        },
        {
          label: "Maintenances en retard",
          value: summary.overdueMaintenanceCount,
          note: "planifiées non démarrées",
          icon: "tools" as const,
          tone: "orange",
        },
        {
          label: "Notifications non lues",
          value: summary.unreadNotificationCount,
          note: "ouvrir le centre",
          icon: "bell" as const,
          tone: "blue",
          href: "/notifications",
        },
      ]
    : [];
  const recentEquipments = summary?.recentEquipments ?? [];
  const allRecentSelected =
    recentEquipments.length > 0 &&
    recentEquipments.every((equipment) =>
      selectedIds.includes(equipment.id),
    );

  // Retire les éléments traités de la sélection puis recharge le résumé.
  function refreshAfterTrash(ids: string[]) {
    setSelectedIds((current) => current.filter((id) => !ids.includes(id)));
    setRefreshVersion((version) => version + 1);
  }

  return (
    <div className="dashboard-content">
      {/* En-tête avec accès direct aux rapports et à l’inventaire. */}
      <section className="welcome-row">
        <div>
          <div className="eyebrow">VOTRE PARC, EN UN COUP D’ŒIL</div>
          <h1>Tableau de bord</h1>
          <p>Indicateurs et activités calculés depuis les données de la plateforme.</p>
        </div>
        <div className="welcome-actions">
          <Link className="secondary-button" href="/reports">
            <Icon name="chart" size={16} />
            Rapports
          </Link>
          <Link className="primary-button" href="/inventory">
            <Icon name="box" size={17} />
            Voir l’inventaire
          </Link>
        </div>
      </section>

      {!token && (
        <div className="inventory-notice">
          Connectez-vous pour charger les indicateurs du tableau de bord.
          <Link href="/login"> Se connecter</Link>
        </div>
      )}
      {error && <div className="inventory-error" role="alert">{error}</div>}

      {/* Cartes des indicateurs clés du parc. */}
      <section className="metric-grid" aria-label="Indicateurs clés">
        {metrics.map((metric) => {
          const content = (
            <>
              <div className={`metric-icon metric-icon-${metric.tone}`}>
                <Icon name={metric.icon} size={19} />
              </div>
              <div className="metric-label">{metric.label}</div>
              <div className="metric-value">
                {token && loading ? "…" : numberFormat.format(metric.value)}
              </div>
              <div className="metric-foot"><span>{metric.note}</span></div>
            </>
          );
          return "href" in metric && metric.href ? (
            <Link className="metric-card metric-card-link" href={metric.href} key={metric.label}>
              {content}
            </Link>
          ) : (
            <article className="metric-card" key={metric.label}>{content}</article>
          );
        })}
      </section>

      {/* Vue détaillée des statuts et des dernières opérations enregistrées. */}
      <section className="overview-grid">
        <article className="panel status-panel">
          <div className="panel-heading">
            <div>
              <h2>État du parc</h2>
              <p>Répartition des équipements actifs</p>
            </div>
            <span className="panel-period"><Icon name="calendar" size={15} />En temps réel</span>
          </div>
          <div className="status-content">
            <div
              className="donut-chart"
              role="img"
              aria-label={`Disponibles ${summary?.availableCount ?? 0}, affectés ${summary?.assignedCount ?? 0}, en maintenance ${summary?.maintenanceCount ?? 0}, défectueux ${summary?.defectiveCount ?? 0}`}
              style={{ background: chartBackground }}
            >
              <div className="donut-center">
                <strong>{token && loading ? "…" : numberFormat.format(summary?.equipmentCount ?? 0)}</strong>
                <span>équipements</span>
              </div>
            </div>
            <div className="status-legend">
              {[
                ["Disponibles", summary?.availableCount ?? 0, "dot-available"],
                ["Affectés", summary?.assignedCount ?? 0, "dot-assigned"],
                ["En maintenance", summary?.maintenanceCount ?? 0, "dot-maintenance"],
                ["Défectueux / hors service", summary?.defectiveCount ?? 0, "dot-defective"],
              ].map(([label, count, dot]) => (
                <div className="legend-row" key={label}>
                  <span className="legend-label">
                    <i className={`legend-dot ${dot}`} />
                    {label}
                  </span>
                  <strong>{token && loading ? "…" : numberFormat.format(Number(count))}</strong>
                </div>
              ))}
            </div>
          </div>
          <div className="status-footnote">
            <span className="footnote-check">✓</span>
            <span>
              <strong>{token && loading ? "…" : numberFormat.format(summary?.maintenanceCount ?? 0)}</strong>
              {" "}équipement(s) déclaré(s) en maintenance
            </span>
          </div>
        </article>

        <article className="panel activity-panel">
          <div className="panel-heading">
            <div><h2>Activité récente</h2><p>Dernières affectations, incidents et interventions</p></div>
            <span className="activity-count">{summary?.recentActivities.length ?? 0}</span>
          </div>
          <div className="activity-list">
            {summary?.recentActivities.map((activity) => (
              <div className="activity-item" key={activity.id}>
                <div className={`activity-avatar ${
                  activity.kind === "INCIDENT" ? "avatar-peach" :
                    activity.kind === "MAINTENANCE" ? "avatar-lavender" : "avatar-mint"
                }`}>
                  {activity.kind === "INCIDENT" ? "IN" : activity.kind === "MAINTENANCE" ? "MA" : "AF"}
                </div>
                <div className="activity-copy">
                  <strong>{activity.title}</strong>
                  <span>{activity.description}</span>
                  <small><Icon name="clock" size={12} />{formatDate(activity.occurredAt)}</small>
                </div>
              </div>
            ))}
            {!loading && summary?.recentActivities.length === 0 && (
              <p className="management-empty">Aucune activité enregistrée.</p>
            )}
            {token && loading && <p className="management-empty">Chargement…</p>}
          </div>
        </article>
      </section>

      {/* Tableau des équipements récents avec sélection pour actions groupées. */}
      <section className="panel equipment-panel" id="equipment-list">
        <div className="panel-heading equipment-heading">
          <div><h2>Équipements récemment modifiés</h2><p>Dernières fiches mises à jour dans l’inventaire.</p></div>
          <Link className="text-link" href="/inventory">Tout l’inventaire <Icon name="arrow" size={15} /></Link>
        </div>
        {selectedIds.length > 0 && (
          <TrashSelectionActions
            type="EQUIPMENT"
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            onComplete={refreshAfterTrash}
            disabled={loading}
          />
        )}
        <div className="table-scroll">
          <table className="equipment-table">
            <thead><tr><th scope="col" className="inventory-selection-column"><input type="checkbox" aria-label="Sélectionner tous les équipements affichés" checked={allRecentSelected} disabled={loading || recentEquipments.length === 0} onChange={(event) => setSelectedIds(event.target.checked ? recentEquipments.map((equipment) => equipment.id) : [])} /></th><th>ÉQUIPEMENT</th><th>EMPLACEMENT</th><th>STATUT</th><th>CODE</th><th>ACTIONS</th></tr></thead>
            <tbody>
              {recentEquipments.map((equipment) => {
                const status = equipment.hasActiveAssignment
                  ? { label: "Affecté", tone: "blue" }
                  : equipmentStatuses[equipment.operatingStatus] ?? {
                      label: equipment.operatingStatus,
                      tone: "neutral",
                    };
                return (
                  <tr key={equipment.id} className={selectedIds.includes(equipment.id) ? "inventory-selected-row" : undefined}>
                    <td className="inventory-selection-column"><input type="checkbox" aria-label={`Sélectionner ${equipment.name}`} checked={selectedIds.includes(equipment.id)} disabled={loading} onChange={(event) => setSelectedIds((ids) => event.target.checked ? [...ids, equipment.id] : ids.filter((id) => id !== equipment.id))} /></td>
                    <td>
                      <div className="equipment-name-cell">
                        <div className="equipment-avatar avatar-mint">{equipment.code.slice(-2)}</div>
                        <div className="equipment-copy">
                          <strong>{equipment.name}</strong>
                          <span>{[equipment.brand, equipment.category.name].filter(Boolean).join(" · ")}</span>
                        </div>
                      </div>
                    </td>
                    <td>{equipment.location?.name ?? "—"}</td>
                    <td><span className={`status-pill status-${status.tone}`}><i />{status.label}</span></td>
                    <td className="asset-code">{equipment.code}</td>
                    <td><TrashRowAction type="EQUIPMENT" id={equipment.id} onComplete={() => refreshAfterTrash([equipment.id])} /></td>
                  </tr>
                );
              })}
              {!loading && summary?.recentEquipments.length === 0 && (
                <tr><td className="inventory-empty" colSpan={6}>Aucun équipement actif.</td></tr>
              )}
              {token && loading && <tr><td className="inventory-empty" colSpan={6}>Chargement…</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="table-footer">
          <span>{summary?.recentEquipments.length ?? 0} équipement(s) affiché(s)</span>
          <span className="inventory-api-label">Données de la base</span>
        </div>
      </section>
    </div>
  );
}
