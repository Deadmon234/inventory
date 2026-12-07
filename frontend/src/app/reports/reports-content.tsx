"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { jsPDF } from "jspdf";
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

type NamedCount = { id: string | null; name?: string; count: number; status?: string };
type StatusCount = { status: string; count: number };

type ReportFilters = {
  categories: { id: string; name: string }[];
  departments: { id: string; name: string }[];
  locations: { id: string; name: string }[];
};

type ReportQuery = {
  from: string;
  to: string;
  departmentId: string;
  locationId: string;
  categoryId: string;
};

type Report = {
  equipment: {
    total: number;
    byOperatingStatus: StatusCount[];
    availability: {
      available: number;
      assigned: number;
      maintenance: number;
      outOfService: number;
      defective: number;
    };
    byDepartment: { id: string; name: string; count: number }[];
    byLocation: { id: string; name: string; count: number }[];
    byCategory: { id: string; name: string; count: number }[];
  };
  incidents: {
    total: number;
    byStatus: StatusCount[];
    byPriority: StatusCount[];
    averageResolutionHours: number | null;
    topEquipments: { id: string; code: string; name: string; count: number }[];
  };
  maintenance: {
    total: number;
    byStatus: StatusCount[];
    overdueCount: number;
    completedCost: number;
    averageDurationHours: number | null;
  };
  assignments: {
    total: number;
    byStatus: NamedCount[];
    byBeneficiary: NamedCount[];
  };
};

const labels: Record<string, string> = {
  FUNCTIONAL: "Fonctionnel",
  DEFECTIVE: "Défectueux",
  MAINTENANCE: "Maintenance",
  OUT_OF_SERVICE: "Hors service",
  NEW: "Nouveau",
  DIAGNOSIS: "Diagnostic",
  WAITING_PARTS: "Attente pièces",
  RESOLVED: "Résolu",
  CLOSED: "Clôturé",
  LOW: "Basse",
  MEDIUM: "Moyenne",
  HIGH: "Haute",
  URGENT: "Urgente",
  PLANNED: "Planifiée",
  IN_PROGRESS: "En cours",
  COMPLETED: "Terminée",
  CANCELLED: "Annulée",
  ACTIVE: "Active",
  RETURNED: "Restituée",
  EMPLOYEE: "Employé",
  DEPARTMENT: "Département",
  LOCATION: "Emplacement",
};

const numberFormat = new Intl.NumberFormat("fr-FR");
const moneyFormat = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "XOF",
  maximumFractionDigits: 0,
});

// Convertit les valeurs d’énumération API en libellés français.
function labelOf(value: string): string {
  return labels[value] ?? value;
}

// Génère et télécharge un CSV compatible avec les tableurs francophones.
function downloadCsv(report: Report) {
  const rows = [
    ["Section", "Indicateur", "Valeur"],
    ["Parc", "Équipements actifs", String(report.equipment.total)],
    ["Parc", "Disponibles", String(report.equipment.availability.available)],
    ["Parc", "Affectés", String(report.equipment.availability.assigned)],
    ["Incidents", "Total", String(report.incidents.total)],
    ["Incidents", "Délai moyen (h)", String(report.incidents.averageResolutionHours ?? "")],
    ["Maintenance", "Total", String(report.maintenance.total)],
    ["Maintenance", "En retard", String(report.maintenance.overdueCount)],
    ["Maintenance", "Coût clôturé", String(report.maintenance.completedCost)],
    ["Affectations", "Total", String(report.assignments.total)],
    ...report.incidents.topEquipments.map((item) => [
      "Incidents fréquents",
      `${item.code} ${item.name}`,
      String(item.count),
    ]),
  ];
  const csv = rows
    .map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(";"))
    .join("\n");
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "peex-rapport.csv";
  link.click();
  URL.revokeObjectURL(url);
}

// Compose le PDF paginé à partir des mêmes filtres et indicateurs du rapport.
function downloadPdf(
  report: Report,
  query: ReportQuery,
  filters: ReportFilters | null,
) {
  const document = new jsPDF();
  const margin = 16;
  const pageWidth = document.internal.pageSize.getWidth();
  const pageHeight = document.internal.pageSize.getHeight();
  const contentWidth = pageWidth - margin * 2;
  let cursorY = 20;

  document.setProperties({
    title: "Rapport PEEX Inventory",
    subject: "Synthèse du patrimoine, des incidents, de la maintenance et des affectations",
    creator: "PEEX Inventory",
  });
  document.setFont("helvetica", "bold");
  document.setFontSize(19);
  document.setTextColor(20, 48, 38);
  document.text("PEEX Inventory — Rapports", margin, cursorY);
  cursorY += 9;
  document.setFont("helvetica", "normal");
  document.setFontSize(9);
  document.setTextColor(90, 105, 96);
  document.text(
    `Généré le ${new Intl.DateTimeFormat("fr-FR", {
      dateStyle: "long",
      timeStyle: "short",
    }).format(new Date())}`,
    margin,
    cursorY,
  );
  cursorY += 11;

  // Ajoute une page lorsque le contenu suivant dépasserait la marge inférieure.
  function ensureSpace(height: number) {
    if (cursorY + height <= pageHeight - margin) return;
    document.addPage();
    cursorY = 18;
    document.setFont("helvetica", "normal");
    document.setFontSize(8);
    document.setTextColor(90, 105, 96);
    document.text("PEEX Inventory · Rapports", margin, 11);
  }

  // Présente une section PDF et répartit ses lignes sur plusieurs pages.
  function addSection(title: string, rows: [string, string][]) {
    ensureSpace(14);
    document.setFont("helvetica", "bold");
    document.setFontSize(12);
    document.setTextColor(13, 96, 70);
    document.text(title, margin, cursorY);
    cursorY += 7;

    for (const [label, value] of rows) {
      const lines = document.splitTextToSize(`${label} : ${value}`, contentWidth);
      const height = lines.length * 5 + 2;
      ensureSpace(height);
      document.setFont("helvetica", "normal");
      document.setFontSize(9);
      document.setTextColor(38, 55, 45);
      document.text(lines, margin, cursorY);
      cursorY += height;
    }
    cursorY += 4;
  }

  const selectedName = (
    id: string,
    values: { id: string; name: string }[] | undefined,
  ) => values?.find((item) => item.id === id)?.name ?? id;

  addSection("Filtres appliqués", [
    ["Période", `${query.from || "Sans début"} — ${query.to || "Sans fin"}`],
    [
      "Département",
      query.departmentId
        ? selectedName(query.departmentId, filters?.departments)
        : "Tous",
    ],
    [
      "Emplacement",
      query.locationId
        ? selectedName(query.locationId, filters?.locations)
        : "Tous",
    ],
    [
      "Catégorie",
      query.categoryId
        ? selectedName(query.categoryId, filters?.categories)
        : "Toutes",
    ],
  ]);
  addSection("Synthèse", [
    ["Équipements actifs", numberFormat.format(report.equipment.total)],
    ["Incidents", numberFormat.format(report.incidents.total)],
    ["Maintenances", numberFormat.format(report.maintenance.total)],
    ["Affectations", numberFormat.format(report.assignments.total)],
  ]);
  addSection("Parc et disponibilité", [
    ["Disponibles", numberFormat.format(report.equipment.availability.available)],
    ["Affectés", numberFormat.format(report.equipment.availability.assigned)],
    ["En maintenance", numberFormat.format(report.equipment.availability.maintenance)],
    ["Défectueux", numberFormat.format(report.equipment.availability.defective)],
    ["Hors service", numberFormat.format(report.equipment.availability.outOfService)],
    ...report.equipment.byOperatingStatus.map(
      (item) => [`État · ${labelOf(item.status)}`, numberFormat.format(item.count)] as [string, string],
    ),
    ...report.equipment.byDepartment.map(
      (item) => [`Département · ${item.name}`, numberFormat.format(item.count)] as [string, string],
    ),
    ...report.equipment.byLocation.map(
      (item) => [`Emplacement · ${item.name}`, numberFormat.format(item.count)] as [string, string],
    ),
    ...report.equipment.byCategory.map(
      (item) => [`Catégorie · ${item.name}`, numberFormat.format(item.count)] as [string, string],
    ),
  ]);
  addSection("Incidents", [
    [
      "Délai moyen de résolution",
      report.incidents.averageResolutionHours === null
        ? "Non disponible"
        : `${numberFormat.format(report.incidents.averageResolutionHours)} h`,
    ],
    ...report.incidents.byStatus.map(
      (item): [string, string] => [
        `Statut · ${labelOf(item.status)}`,
        numberFormat.format(item.count),
      ],
    ),
    ...report.incidents.byPriority.map(
      (item): [string, string] => [
        `Priorité · ${labelOf(item.status)}`,
        numberFormat.format(item.count),
      ],
    ),
    ...report.incidents.topEquipments.map(
      (item): [string, string] => [
        `${item.code} · ${item.name}`,
        numberFormat.format(item.count),
      ],
    ),
  ]);
  addSection("Maintenance", [
    ["En retard", numberFormat.format(report.maintenance.overdueCount)],
    ["Coût des interventions terminées", moneyFormat.format(report.maintenance.completedCost)],
    [
      "Durée moyenne",
      report.maintenance.averageDurationHours === null
        ? "Non disponible"
        : `${numberFormat.format(report.maintenance.averageDurationHours)} h`,
    ],
    ...report.maintenance.byStatus.map(
      (item) => [`Statut · ${labelOf(item.status)}`, numberFormat.format(item.count)] as [string, string],
    ),
  ]);
  addSection("Affectations", [
    ...report.assignments.byStatus.map(
      (item) => [
        `Statut · ${labelOf(String(item.id ?? "—"))}`,
        numberFormat.format(item.count),
      ] as [string, string],
    ),
    ...report.assignments.byBeneficiary.map(
      (item) => [
        `Bénéficiaire · ${labelOf(String(item.id ?? "—"))}`,
        numberFormat.format(item.count),
      ] as [string, string],
    ),
  ]);

  document.save(`peex-rapport-${new Date().toISOString().slice(0, 10)}.pdf`);
}

function CountBars({ items }: { items: { key: string; label: string; count: number }[] }) {
  const max = Math.max(1, ...items.map((item) => item.count));
  return (/* Chaque barre est proportionnelle à la valeur maximale de la série. */
    <div className="report-bars">
      {items.map((item) => (
        <div key={item.key}>
          <div className="report-bar-label">
            <span>{item.label}</span>
            <strong>{numberFormat.format(item.count)}</strong>
          </div>
          <div className="report-bar-track">
            <span style={{ width: `${(item.count / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

// Charge les agrégats et fournit filtres, graphiques et exports CSV/PDF.
export default function ReportsContent() {
  const token = useSyncExternalStore(
    subscribeToSession,
    getAccessToken,
    getServerAccessToken,
  );
  const [filters, setFilters] = useState<ReportFilters | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [query, setQuery] = useState<ReportQuery>({
    from: "",
    to: "",
    departmentId: "",
    locationId: "",
    categoryId: "",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Charge les options de filtrage pour les données organisationnelles.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    requestApi<ReportFilters>("/api/reports/filters")
      .then((result) => {
        if (!result) throw new Error("L’API n’a pas renvoyé les filtres.");
        if (!cancelled) setFilters(result);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        if (cause instanceof ApiError && cause.status === 401) clearSession();
        setError(cause instanceof Error ? cause.message : "Impossible de charger les filtres.");
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  // Recharge le rapport lorsque les filtres changent ou après une action.
  useEffect(() => {
    if (!token) return;
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value) params.set(key, value);
    }
    let cancelled = false;
    requestApi<Report>(`/api/reports${params.size ? `?${params}` : ""}`)
      .then((result) => {
        if (!result) throw new Error("L’API n’a pas renvoyé le rapport.");
        if (!cancelled) {
          setReport(result);
          setError(null);
        }
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        if (cause instanceof ApiError && cause.status === 401) clearSession();
        setError(cause instanceof Error ? cause.message : "Impossible de charger le rapport.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshVersion, token, query]);

  const topEquipments = report?.incidents.topEquipments ?? [];
  const allTopEquipmentsSelected =
    topEquipments.length > 0 &&
    topEquipments.every((item) => selectedIds.includes(item.id));

  // Recharge le rapport après une action de corbeille sur un équipement.
  function refreshAfterTrash(ids: string[]) {
    setSelectedIds((current) => current.filter((id) => !ids.includes(id)));
    setLoading(true);
    setRefreshVersion((version) => version + 1);
  }

  const metrics = report
    ? [
        ["Parc actif", report.equipment.total, "équipements"],
        ["Incidents", report.incidents.total, "sur la période"],
        ["Maintenances", report.maintenance.total, `${report.maintenance.overdueCount} en retard`],
        ["Affectations", report.assignments.total, "selon les filtres"],
      ]
    : [];

  return (
    <div className="dashboard-content management-page">
      {/* En-tête et exports, disponibles quand les résultats sont chargés. */}
      <section className="welcome-row">
        <div>
          <div className="eyebrow">PILOTAGE DU PATRIMOINE</div>
          <h1>Rapports</h1>
          <p>Synthèse du parc, des incidents, des interventions et des affectations.</p>
        </div>
        <div className="report-export-actions">
          <button
            type="button"
            className="primary-button"
            disabled={!report || loading}
            onClick={() => report && downloadCsv(report)}
          >
            <Icon name="download" size={16} />
            Exporter CSV
          </button>
          <button
            type="button"
            className="primary-button"
            disabled={!report || loading}
            onClick={() => report && downloadPdf(report, query, filters)}
          >
            <Icon name="download" size={16} />
            Exporter PDF
          </button>
        </div>
      </section>

      {/* Paramètres de période et filtres d’organisation du rapport. */}
      <form className="report-filters" onSubmit={(event) => event.preventDefault()}>
        <label>
          Du
          <input
            type="date"
            value={query.from}
            onChange={(event) => {
              setLoading(true);
              setQuery((current) => ({ ...current, from: event.target.value }));
              setSelectedIds([]);
            }}
          />
        </label>
        <label>
          Au
          <input
            type="date"
            value={query.to}
            onChange={(event) => {
              setLoading(true);
              setQuery((current) => ({ ...current, to: event.target.value }));
              setSelectedIds([]);
            }}
          />
        </label>
        <label>
          Département
          <select
            value={query.departmentId}
            onChange={(event) => {
              setLoading(true);
              setQuery((current) => ({ ...current, departmentId: event.target.value }));
              setSelectedIds([]);
            }}
          >
            <option value="">Tous</option>
            {filters?.departments.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </label>
        <label>
          Emplacement
          <select
            value={query.locationId}
            onChange={(event) => {
              setLoading(true);
              setQuery((current) => ({ ...current, locationId: event.target.value }));
              setSelectedIds([]);
            }}
          >
            <option value="">Tous</option>
            {filters?.locations.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </label>
        <label>
          Catégorie
          <select
            value={query.categoryId}
            onChange={(event) => {
              setLoading(true);
              setQuery((current) => ({ ...current, categoryId: event.target.value }));
              setSelectedIds([]);
            }}
          >
            <option value="">Toutes</option>
            {filters?.categories.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </label>
      </form>

      {error ? <div className="inventory-error" role="alert">{error}</div> : null}

      <section className="metric-grid report-metric-grid" aria-label="Indicateurs du rapport">
        {metrics.map(([label, value, note]) => (
          <article className="metric-card" key={label}>
            <div className="metric-label">{label}</div>
            <div className="metric-value">{loading ? "…" : numberFormat.format(Number(value))}</div>
            <div className="metric-foot"><span>{note}</span></div>
          </article>
        ))}
      </section>

      {report ? (
        /* Répartitions par domaine et sélection des équipements incidentés. */
        <section className="report-grid">
          <article className="panel">
            <div className="panel-heading"><div><h2>État du parc</h2><p>Équipements actifs selon les filtres d’organisation.</p></div></div>
            <CountBars
              items={report.equipment.byOperatingStatus.map((item) => ({
                key: item.status,
                label: labelOf(item.status),
                count: item.count,
              }))}
            />
          </article>
          <article className="panel">
            <div className="panel-heading"><div><h2>Incidents</h2><p>Délai moyen de résolution : {report.incidents.averageResolutionHours ?? "—"} h</p></div></div>
            <CountBars
              items={report.incidents.byStatus.map((item) => ({
                key: item.status,
                label: labelOf(item.status),
                count: item.count,
              }))}
            />
          </article>
          <article className="panel">
            <div className="panel-heading"><div><h2>Maintenance</h2><p>Coût des interventions terminées : {moneyFormat.format(report.maintenance.completedCost)}</p></div></div>
            <CountBars
              items={report.maintenance.byStatus.map((item) => ({
                key: item.status,
                label: labelOf(item.status),
                count: item.count,
              }))}
            />
            <p className="report-note">Durée moyenne : {report.maintenance.averageDurationHours ?? "—"} h · {report.maintenance.overdueCount} intervention(s) en retard.</p>
          </article>
          <article className="panel">
            <div className="panel-heading"><div><h2>Répartition</h2><p>Parc par catégorie et affectations par bénéficiaire.</p></div></div>
            <CountBars
              items={[
                ...report.equipment.byCategory.map((item) => ({
                  key: `category-${item.id}`,
                  label: item.name,
                  count: item.count,
                })),
                ...report.assignments.byBeneficiary.map((item) => ({
                  key: `beneficiary-${item.id ?? "none"}`,
                  label: `Affectation · ${labelOf(String(item.id ?? "—"))}`,
                  count: item.count,
                })),
              ]}
            />
          </article>
          <article className="panel report-span">
            <div className="panel-heading"><div><h2>Équipements les plus incidentés</h2><p>Les dix fiches qui concentrent le plus de déclarations.</p></div></div>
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
                <thead><tr><th scope="col" className="inventory-selection-column"><input type="checkbox" aria-label="Sélectionner tous les équipements affichés" checked={allTopEquipmentsSelected} disabled={loading || topEquipments.length === 0} onChange={(event) => setSelectedIds(event.target.checked ? topEquipments.map((item) => item.id) : [])} /></th><th>CODE</th><th>ÉQUIPEMENT</th><th>INCIDENTS</th><th>ACTIONS</th></tr></thead>
                <tbody>
                  {topEquipments.map((item) => (
                    <tr key={item.id} className={selectedIds.includes(item.id) ? "inventory-selected-row" : undefined}>
                      <td className="inventory-selection-column"><input type="checkbox" aria-label={`Sélectionner ${item.name}`} checked={selectedIds.includes(item.id)} disabled={loading} onChange={(event) => setSelectedIds((ids) => event.target.checked ? [...ids, item.id] : ids.filter((id) => id !== item.id))} /></td>
                      <td className="asset-code">{item.code}</td>
                      <td>{item.name}</td>
                      <td>{numberFormat.format(item.count)}</td>
                      <td><TrashRowAction type="EQUIPMENT" id={item.id} onComplete={() => refreshAfterTrash([item.id])} /></td>
                    </tr>
                  ))}
                  {topEquipments.length === 0 ? (
                    <tr><td className="inventory-empty" colSpan={5}>Aucun incident sur cette période.</td></tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </article>
        </section>
      ) : null}
    </div>
  );
}
