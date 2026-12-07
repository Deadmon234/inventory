"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { FormEvent } from "react";
import { Icon, type IconName } from "@/components/icon";
import { ModalDialog } from "@/components/modal-dialog";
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

type PersonKind = "employees" | "interns";
type ReferenceKind =
  | "categories"
  | "departments"
  | "locations"
  | PersonKind;
type EmployeeType = "EMPLOYEE" | "STAGIAIRE";

type NamedReference = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  active: boolean;
};

type EmployeeReference = {
  id: string;
  matricule: string;
  firstname: string;
  lastname: string;
  email: string | null;
  phone: string | null;
  type: EmployeeType;
  position: string | null;
  status: string;
  department: { id: string; name: string } | null;
};

type LocationReference = NamedReference & {
  parent: { id: string; name: string } | null;
};

type ReferenceData = {
  categories: NamedReference[];
  departments: NamedReference[];
  locations: LocationReference[];
  employees: EmployeeReference[];
};

type FormValues = {
  name: string;
  description: string;
  parentId: string;
  firstname: string;
  lastname: string;
  email: string;
  phone: string;
  departmentId: string;
  position: string;
};

// Valeurs initiales communes aux formulaires de références.
const initialForm: FormValues = {
  name: "",
  description: "",
  parentId: "",
  firstname: "",
  lastname: "",
  email: "",
  phone: "",
  departmentId: "",
  position: "",
};

// Fabrique un code lisible et garantit son unicité dans les références visibles.
function getGeneratedCode(prefix: string, value: string, usedCodes: string[]) {
  const slug = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const base = `${prefix}-${slug || "REFERENCE"}`.slice(0, 50);
  const existingCodes = new Set(usedCodes.map((code) => code.toUpperCase()));

  if (!existingCodes.has(base)) return base;

  for (let suffix = 2; ; suffix += 1) {
    const suffixText = `-${suffix}`;
    const candidate = `${base.slice(0, 50 - suffixText.length)}${suffixText}`;
    if (!existingCodes.has(candidate)) return candidate;
  }
}

// Libellés, icônes et types API propres à chaque rubrique de références.
const kindLabels: Record<ReferenceKind, string> = {
  categories: "Catégories",
  departments: "Départements",
  locations: "Emplacements",
  employees: "Employés",
  interns: "Stagiaires",
};

const kindSingularLabels: Record<ReferenceKind, string> = {
  categories: "catégorie",
  departments: "département",
  locations: "emplacement",
  employees: "employé",
  interns: "stagiaire",
};

const trashTypeByReference: Record<ReferenceKind, TrashType> = {
  categories: "CATEGORY",
  departments: "DEPARTMENT",
  locations: "LOCATION",
  employees: "EMPLOYEE",
  interns: "EMPLOYEE",
};

const kindMeta: Record<
  ReferenceKind,
  { icon: IconName; tone: string; text: string }
> = {
  categories: {
    icon: "box",
    tone: "metric-icon-green",
    text: "Familles utilisées pour classer les équipements.",
  },
  departments: {
    icon: "users",
    tone: "metric-icon-blue",
    text: "Services auxquels les employés sont rattachés.",
  },
  locations: {
    icon: "pin",
    tone: "metric-icon-lime",
    text: "Sites et emplacements, y compris leur hiérarchie.",
  },
  employees: {
    icon: "assignment",
    tone: "metric-icon-orange",
    text: "Personnes qui peuvent recevoir une affectation.",
  },
  interns: {
    icon: "users",
    tone: "metric-icon-blue",
    text: "Stagiaires pouvant recevoir une affectation.",
  },
};

function isPersonKind(kind: ReferenceKind): kind is PersonKind {
  return kind === "employees" || kind === "interns";
}

// Convertit le choix d’interface Employé/Stagiaire en valeur API.
function employeeTypeForKind(kind: PersonKind): EmployeeType {
  return kind === "interns" ? "STAGIAIRE" : "EMPLOYEE";
}

// Les stagiaires utilisent la même route API que les employés.
function employeeApiKind(kind: ReferenceKind) {
  return kind === "interns" ? "employees" : kind;
}

// Gère le répertoire des références et les opérations disponibles à ADMIN.
export default function ReferencesContent() {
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
  const isAdmin = user?.role === "ADMIN";
  const [kind, setKind] = useState<ReferenceKind>("categories");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");
  const [formKind, setFormKind] = useState<ReferenceKind>("categories");
  const [references, setReferences] = useState<ReferenceData | null>(null);
  const [form, setForm] = useState<FormValues>(initialForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  // Calcule le prochain code de référence à partir de la rubrique du formulaire.
  const generatedCode = (() => {
    if (formKind === "categories") {
      return getGeneratedCode(
        "CAT",
        form.name,
        references?.categories.map((category) => category.code) ?? [],
      );
    }
    if (formKind === "departments") {
      return getGeneratedCode(
        "DEP",
        form.name,
        references?.departments.map((department) => department.code) ?? [],
      );
    }
    if (formKind === "locations") {
      return getGeneratedCode(
        "LOC",
        form.name,
        references?.locations.map((location) => location.code) ?? [],
      );
    }
    return getGeneratedCode(
      "EMP",
      `${form.firstname} ${form.lastname}`,
      references?.employees.map((employee) => employee.matricule) ?? [],
    );
  })();

  // Charge les références uniquement pour un administrateur connecté.
  useEffect(() => {
    if (!token || !isAdmin) return;
    let cancelled = false;
    requestApi<ReferenceData>("/api/references")
      .then((result) => {
        if (!result) throw new Error("L’API n’a pas renvoyé les références.");
        if (!cancelled) {
          setReferences(result);
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Impossible de charger les références.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isAdmin, token]);

  // Met à jour un champ sans remplacer les autres valeurs saisies.
  function updateField<K extends keyof FormValues>(
    key: K,
    value: FormValues[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  // Initialise le formulaire pour une nouvelle référence.
  function openCreateForm() {
    setEditingId(null);
    setFormKind(kind);
    setForm(initialForm);
    setFormError(null);
    setError(null);
    setNotice(null);
    setFormOpen(true);
  }

  // Préremplit le formulaire correspondant au type de référence sélectionné.
  function editReference(id: string) {
    if (!references) return;
    setFormKind(kind);
    if (isPersonKind(kind)) {
      const employee = references.employees.find(
        (item) =>
          item.id === id && item.type === employeeTypeForKind(kind),
      );
      if (!employee) return;
      setEditingId(id);
      setForm({
        name: "",
        description: "",
        parentId: "",
        firstname: employee.firstname,
        lastname: employee.lastname,
        email: employee.email ?? "",
        phone: employee.phone ?? "",
        departmentId: employee.department?.id ?? "",
        position: employee.position ?? "",
      });
      setFormError(null);
      setFormOpen(true);
      return;
    }

    if (kind === "locations") {
      const location = references.locations.find((item) => item.id === id);
      if (!location) return;
      setEditingId(id);
      setForm({
        ...initialForm,
        name: location.name,
        description: location.description ?? "",
        parentId: location.parent?.id ?? "",
      });
      setFormError(null);
      setFormOpen(true);
      return;
    }

    const item = references[kind].find((reference) => reference.id === id);
    if (!item) return;
    setEditingId(id);
    setForm({
      ...initialForm,
      name: item.name,
      description: item.description ?? "",
    });
    setFormError(null);
    setFormOpen(true);
  }

  // Ferme le formulaire et abandonne les valeurs non enregistrées.
  function cancelEdit() {
    setFormOpen(false);
    setEditingId(null);
    setForm(initialForm);
    setFormError(null);
  }

  // Recharge les données après une création, modification ou activation.
  async function reloadReferences() {
    const updated = await requestApi<ReferenceData>("/api/references");
    if (!updated) throw new Error("Impossible de recharger les références.");
    setReferences(updated);
  }

  // Construit le corps propre à la catégorie, au département, au lieu ou à la personne.
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    setNotice(null);
    let body: Record<string, string | null>;
    if (formKind === "categories" || formKind === "departments") {
      body = {
        code: editingId
          ? (references?.[formKind].find(
              (item) => item.id === editingId,
            )?.code ?? generatedCode)
          : generatedCode,
        name: form.name,
        description: form.description,
      };
    } else if (formKind === "locations") {
      body = {
        code: editingId
          ? (references?.locations.find((item) => item.id === editingId)
              ?.code ?? generatedCode)
          : generatedCode,
        name: form.name,
        description: form.description,
        parentId: form.parentId || null,
      };
    } else {
      body = {
        type: employeeTypeForKind(formKind),
        matricule: editingId
          ? (references?.employees.find((item) => item.id === editingId)
              ?.matricule ?? generatedCode)
          : generatedCode,
        firstname: form.firstname,
        lastname: form.lastname,
        email: editingId ? form.email || null : form.email.trim(),
        phone: form.phone,
        departmentId: form.departmentId || null,
        position: form.position,
      };
    }

    let saved = false;
    try {
      await requestApi(
        editingId
          ? `/api/references/${employeeApiKind(formKind)}/${editingId}`
          : `/api/references/${employeeApiKind(formKind)}`,
        {
          method: editingId ? "PATCH" : "POST",
          body: JSON.stringify(body),
        },
      );
      saved = true;
      const wasEditing = Boolean(editingId);
      setKind(formKind);
      setFormOpen(false);
      setEditingId(null);
      setForm(initialForm);
      setNotice(
        `${kindLabels[formKind]} : enregistrement ${wasEditing ? "mis à jour" : "créé"}.${!wasEditing && isPersonKind(formKind) ? " Un e-mail de bienvenue a été placé dans la file d’envoi." : ""}`,
      );
      await reloadReferences();
    } catch (cause) {
      const message =
        cause instanceof Error
          ? cause.message
          : `Impossible de créer cet enregistrement.`;
      if (saved) {
        setError(message);
      } else {
        setFormError(message);
      }
    } finally {
      setSaving(false);
    }
  }

  // Active ou désactive une référence sans supprimer son historique.
  async function setReferenceActive(id: string, active: boolean) {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await requestApi(`/api/references/${employeeApiKind(kind)}/${id}/active`, {
        method: "PATCH",
        body: JSON.stringify({ active }),
      });
      await reloadReferences();
      setNotice(
        `${kindLabels[kind]} : enregistrement ${active ? "réactivé" : "désactivé"}.`,
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Impossible de modifier le statut de cette référence.",
      );
    } finally {
      setSaving(false);
    }
  }

  // Demande une session avant de présenter les références.
  if (!user) {
    return (
      <div className="dashboard-content management-page">
        <section className="welcome-row">
          <div>
            <div className="eyebrow">DONNÉES DE RÉFÉRENCE</div>
            <h1>Références</h1>
            <p>Connectez-vous avec un compte administrateur.</p>
          </div>
          <Link className="primary-button" href="/login">
            Se connecter
          </Link>
        </section>
      </div>
    );
  }

  // L’API limite aussi ces opérations au rôle ADMIN.
  if (!isAdmin) {
    return (
      <div className="dashboard-content management-page">
        <section className="welcome-row">
          <div>
            <div className="eyebrow">DONNÉES DE RÉFÉRENCE</div>
            <h1>Références</h1>
            <p>Cette page est réservée aux administrateurs.</p>
          </div>
        </section>
        <div className="inventory-error" role="alert">
          Accès réservé au rôle ADMIN.
        </div>
      </div>
    );
  }

  // Normalise les différents modèles en lignes partageant les mêmes colonnes.
  const rows = (() => {
    if (!references) return [];
    if (isPersonKind(kind)) {
      return references.employees
        .filter((employee) => employee.type === employeeTypeForKind(kind))
        .map((employee) => ({
          id: employee.id,
          code: employee.matricule,
          name: `${employee.firstname} ${employee.lastname}`,
          details: [
            employee.position,
            employee.department?.name,
            employee.email,
          ]
            .filter(Boolean)
            .join(" · "),
          active: employee.status === "ACTIVE",
        }));
    }
    if (kind === "locations") {
      return references.locations.map((location) => ({
        id: location.id,
        code: location.code,
        name: location.name,
        details: [location.description, location.parent?.name]
          .filter(Boolean)
          .join(" · "),
        active: location.active,
      }));
    }
    return references[kind].map((item) => ({
      id: item.id,
      code: item.code,
      name: item.name,
      details: item.description ?? "",
      active: item.active,
    }));
  })();

  const normalizedQuery = query.trim().toLowerCase();
  const visibleRows = rows.filter((row) => {
    if (statusFilter === "active" && !row.active) return false;
    if (statusFilter === "inactive" && row.active) return false;
    if (!normalizedQuery) return true;
    return `${row.code} ${row.name} ${row.details}`
      .toLowerCase()
      .includes(normalizedQuery);
  });
  const activeCount = rows.filter((row) => row.active).length;
  const selectedVisibleIds = selectedIds.filter((id) =>
    visibleRows.some((row) => row.id === id),
  );
  const allVisibleRowsSelected =
    visibleRows.length > 0 &&
    visibleRows.every((row) => selectedVisibleIds.includes(row.id));

  // Actualise la liste après la mise en corbeille d’une ou plusieurs références.
  function refreshAfterTrash(ids: string[]) {
    setSelectedIds((current) => current.filter((id) => !ids.includes(id)));
    void reloadReferences()
      .then(() => setNotice("Élément placé dans la corbeille."))
      .catch((cause: unknown) =>
        setError(
          cause instanceof Error
            ? cause.message
            : "Impossible de recharger les références.",
        ),
      );
  }

  // Change de rubrique en réinitialisant filtres, formulaire et sélection.
  function selectKind(nextKind: ReferenceKind) {
    setKind(nextKind);
    setQuery("");
    setStatusFilter("all");
    cancelEdit();
    setError(null);
    setNotice(null);
    setSelectedIds([]);
  }

  function referenceCount(nextKind: ReferenceKind) {
    if (!references) return null;
    if (isPersonKind(nextKind)) {
      return references.employees.filter(
        (employee) => employee.type === employeeTypeForKind(nextKind),
      ).length;
    }
    return references[nextKind].length;
  }

  return (
    <div className="dashboard-content management-page">
      {/* Titre de la page et action d’ajout de la référence active. */}
      <section className="welcome-row">
        <div>
          <div className="eyebrow">DONNÉES DE RÉFÉRENCE</div>
          <h1>Références</h1>
          <p>
            Catégories, départements, emplacements, employés et stagiaires
            utilisés dans l’inventaire et les affectations.
          </p>
        </div>
        <button
          className="primary-button inventory-add-button"
          type="button"
          onClick={openCreateForm}
          disabled={loading || saving || !references}
        >
          <Icon name="plus" size={17} />
          Ajouter une référence
        </button>
      </section>

      {error && (
        <div className="inventory-error" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="inventory-notice" role="status">
          {notice}
        </div>
      )}

      {/* Choix entre catégories, départements, lieux, employés et stagiaires. */}
      <section className="reference-directory" aria-label="Types de références">
        {(Object.keys(kindLabels) as ReferenceKind[]).map((value) => {
          const meta = kindMeta[value];
          const total = referenceCount(value);
          return (
            <button
              key={value}
              type="button"
              className={`reference-card${kind === value ? " reference-card-active" : ""}`}
              aria-pressed={kind === value}
              onClick={() => selectKind(value)}
            >
              <span className="reference-card-top">
                <span className={`metric-icon ${meta.tone}`}>
                  <Icon name={meta.icon} size={16} />
                </span>
                <strong className="reference-card-count">
                  {total ?? "—"}
                </strong>
              </span>
              <span className="reference-card-copy">
                <strong>{kindLabels[value]}</strong>
                <span className="reference-card-text">{meta.text}</span>
              </span>
            </button>
          );
        })}
      </section>

      {/* Filtres, sélection multiple et tableau de la rubrique choisie. */}
      <section className="panel management-panel">
        <div className="inventory-panel-heading">
          <div>
            <h2>{kindLabels[kind]}</h2>
            <p>
              {loading
                ? "Chargement des enregistrements."
                : `${visibleRows.length} affiché${visibleRows.length > 1 ? "s" : ""} · ${activeCount} actif${activeCount > 1 ? "s" : ""} sur ${rows.length}`}
            </p>
          </div>
        </div>
        <div className="reference-filters">
          <label className="inventory-search">
            <Icon name="search" size={16} />
            <input
              type="search"
              value={query}
              placeholder={`Rechercher dans ${kindLabels[kind].toLowerCase()}`}
              onChange={(event) => {
                setQuery(event.target.value);
                setSelectedIds([]);
              }}
            />
          </label>
          <div className="reference-status" role="group" aria-label="Statut">
            {(
              [
                ["all", "Tous"],
                ["active", "Actifs"],
                ["inactive", "Inactifs"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={statusFilter === value}
                onClick={() => {
                  setStatusFilter(value);
                  setSelectedIds([]);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {selectedVisibleIds.length > 0 && (
          <TrashSelectionActions
            type={trashTypeByReference[kind]}
            selectedIds={selectedVisibleIds}
            onSelectionChange={setSelectedIds}
            onComplete={refreshAfterTrash}
            disabled={saving || loading}
          />
        )}
        <div className="table-scroll">
          <table className="equipment-table reference-table reference-table-selectable">
            <thead>
              <tr>
                <th scope="col" className="inventory-selection-column">
                  <input
                    type="checkbox"
                    aria-label={`Sélectionner toutes les références affichées dans ${kindLabels[kind]}`}
                    checked={allVisibleRowsSelected}
                    disabled={saving || loading || visibleRows.length === 0}
                    onChange={(event) =>
                      setSelectedIds(
                        event.target.checked
                          ? visibleRows.map((row) => row.id)
                          : [],
                      )
                    }
                  />
                </th>
                <th>RÉFÉRENCE</th>
                <th>DÉTAILS</th>
                <th>STATUT</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => (
                <tr
                  key={row.id}
                  className={
                    selectedVisibleIds.includes(row.id)
                      ? "inventory-selected-row"
                      : undefined
                  }
                >
                  <td className="inventory-selection-column">
                    <input
                      type="checkbox"
                      aria-label={`Sélectionner ${row.name}`}
                      checked={selectedVisibleIds.includes(row.id)}
                      disabled={saving}
                      onChange={(event) =>
                        setSelectedIds((ids) =>
                          event.target.checked
                            ? [...ids, row.id]
                            : ids.filter((id) => id !== row.id),
                        )
                      }
                    />
                  </td>
                  <td>
                    <span className="reference-identity">
                      <strong>{row.name}</strong>
                      <span>{row.code}</span>
                    </span>
                  </td>
                  <td className="reference-details">{row.details || "—"}</td>
                  <td>
                    <span
                      className={`member-status${row.active ? " member-status-active" : ""}`}
                    >
                      <i />
                      {row.active ? "Actif" : "Inactif"}
                    </span>
                  </td>
                  <td>
                    <div className="reference-actions">
                      <button
                        className="reference-action"
                        type="button"
                        onClick={() => editReference(row.id)}
                        disabled={saving}
                      >
                        Modifier
                      </button>
                      <button
                        className="reference-action reference-action-quiet"
                        type="button"
                        onClick={() =>
                          void setReferenceActive(row.id, !row.active)
                        }
                        disabled={saving}
                      >
                        {row.active ? "Désactiver" : "Réactiver"}
                      </button>
                      <TrashRowAction
                        type={trashTypeByReference[kind]}
                        id={row.id}
                        onComplete={() => refreshAfterTrash([row.id])}
                      />
                    </div>
                  </td>
                </tr>
              ))}
              {loading && (
                <tr>
                  <td className="inventory-empty" colSpan={5}>
                    Chargement…
                  </td>
                </tr>
              )}
              {!loading && rows.length === 0 && (
                <tr>
                  <td className="inventory-empty" colSpan={5}>
                    Aucune {kindSingularLabels[kind]} pour le moment. Utilisez
                    « Ajouter une référence » pour en créer une.
                  </td>
                </tr>
              )}
              {!loading && rows.length > 0 && visibleRows.length === 0 && (
                <tr>
                  <td className="inventory-empty" colSpan={5}>
                    Aucun résultat pour cette recherche ou ce statut.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Le dialogue réutilise un formulaire adapté au type sélectionné. */}
      {formOpen && (
        <ModalDialog
          labelledBy="reference-form-title"
          onClose={() => {
            if (!saving) cancelEdit();
          }}
        >
          <form
            className="inventory-dialog-form"
            onSubmit={(event) => void submit(event)}
          >
            <header className="inventory-dialog-header">
              <div>
                <span className="eyebrow">DONNÉES DE RÉFÉRENCE</span>
                <h2 id="reference-form-title">
                  {editingId ? "Modifier" : "Ajouter"}{" "}
                  {kindSingularLabels[formKind]}
                </h2>
                <p>
                  Le code ou matricule est généré automatiquement à partir du
                  nom.
                </p>
              </div>
              <button
                type="button"
                className="inventory-dialog-close"
                onClick={cancelEdit}
                disabled={saving}
                aria-label="Fermer le formulaire"
              >
                ×
              </button>
            </header>
            <div className="inventory-dialog-body">
              {formError && (
                <p className="inventory-dialog-error" role="alert">
                  {formError}
                </p>
              )}
              <label className="inventory-form-field inventory-form-field-wide">
                <span>Type de référence *</span>
                <select
                  required
                  value={formKind}
                  disabled={Boolean(editingId) && !isPersonKind(formKind)}
                  onChange={(event) => {
                    setFormKind(event.target.value as ReferenceKind);
                    if (!editingId) setForm(initialForm);
                    setFormError(null);
                  }}
                >
                  {Object.entries(kindLabels)
                    .filter(
                      ([value]) =>
                        !editingId ||
                        !isPersonKind(formKind) ||
                        value === "employees" ||
                        value === "interns",
                    )
                    .map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                </select>
              </label>
              {!isPersonKind(formKind) ? (
                <>
                  <label className="inventory-form-field">
                    <span>Code généré automatiquement</span>
                    <input
                      readOnly
                      maxLength={50}
                      value={
                        editingId
                          ? (references?.[formKind].find(
                              (item) => item.id === editingId,
                            )?.code ?? generatedCode)
                          : generatedCode
                      }
                    />
                  </label>
                  <label className="inventory-form-field">
                    <span>Nom *</span>
                    <input
                      required
                      maxLength={150}
                      value={form.name}
                      onChange={(event) =>
                        updateField("name", event.target.value)
                      }
                    />
                  </label>
                  {formKind === "locations" && (
                    <label className="inventory-form-field">
                      <span>Emplacement parent</span>
                      <select
                        value={form.parentId}
                        onChange={(event) =>
                          updateField("parentId", event.target.value)
                        }
                      >
                        <option value="">Aucun</option>
                        {references?.locations
                          .filter(
                          (location) =>
                            location.active && location.id !== editingId,
                        )
                          .map((location) => (
                            <option key={location.id} value={location.id}>
                              {location.code} · {location.name}
                            </option>
                          ))}
                      </select>
                    </label>
                  )}
                  <label className="inventory-form-field inventory-form-field-wide">
                    <span>Description</span>
                    <textarea
                      maxLength={5000}
                      rows={3}
                      value={form.description}
                      onChange={(event) =>
                        updateField("description", event.target.value)
                      }
                    />
                  </label>
                </>
              ) : (
                <>
                  <label className="inventory-form-field">
                    <span>Matricule généré automatiquement</span>
                    <input
                      readOnly
                      maxLength={50}
                      value={
                        editingId
                          ? (references?.employees.find(
                              (item) => item.id === editingId,
                            )?.matricule ?? generatedCode)
                          : generatedCode
                      }
                    />
                  </label>
                  <label className="inventory-form-field">
                    <span>Prénom *</span>
                    <input
                      required
                      maxLength={100}
                      value={form.firstname}
                      onChange={(event) =>
                        updateField("firstname", event.target.value)
                      }
                    />
                  </label>
                  <label className="inventory-form-field">
                    <span>Nom *</span>
                    <input
                      required
                      maxLength={100}
                      value={form.lastname}
                      onChange={(event) =>
                        updateField("lastname", event.target.value)
                      }
                    />
                  </label>
                  <label className="inventory-form-field">
                    <span>Adresse e-mail{editingId ? "" : " *"}</span>
                    <input
                      required={!editingId}
                      type="email"
                      maxLength={255}
                      value={form.email}
                      onChange={(event) =>
                        updateField("email", event.target.value)
                      }
                    />
                  </label>
                  <label className="inventory-form-field">
                    <span>Téléphone</span>
                    <input
                      maxLength={50}
                      value={form.phone}
                      onChange={(event) =>
                        updateField("phone", event.target.value)
                      }
                    />
                  </label>
                  <label className="inventory-form-field">
                    <span>Département</span>
                    <select
                      value={form.departmentId}
                      onChange={(event) =>
                        updateField("departmentId", event.target.value)
                      }
                    >
                      <option value="">Aucun</option>
                      {references?.departments
                        .filter((department) => department.active)
                        .map((department) => (
                          <option key={department.id} value={department.id}>
                            {department.code} · {department.name}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label className="inventory-form-field inventory-form-field-wide">
                    <span>Fonction</span>
                    <input
                      maxLength={150}
                      value={form.position}
                      onChange={(event) =>
                        updateField("position", event.target.value)
                      }
                    />
                  </label>
                </>
              )}
            </div>
            <footer className="inventory-dialog-footer">
              <button
                type="button"
                className="inventory-dialog-cancel"
                onClick={cancelEdit}
                disabled={saving}
              >
                Annuler
              </button>
              <button
                className="primary-button"
                type="submit"
                disabled={saving || loading}
              >
                {saving
                  ? "Enregistrement…"
                  : editingId
                    ? "Enregistrer"
                    : `Créer ${kindSingularLabels[formKind]}`}
              </button>
            </footer>
          </form>
        </ModalDialog>
      )}
    </div>
  );
}
