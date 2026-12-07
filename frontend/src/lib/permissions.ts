export const APP_ROLES = [
  "ADMIN",
  "RESPONSABLE",
  "SUPERVISEUR",
  "AGENT",
  "TECHNICIEN",
] as const;

export type AppRole = (typeof APP_ROLES)[number];

export type WorkspaceSection =
  | "dashboard"
  | "inventory"
  | "assignments"
  | "incidents"
  | "maintenance"
  | "team"
  | "references"
  | "trash"
  | "settings"
  | "reports"
  | "notifications"
  | "help"
  | "profile";

const sectionsByRole: Record<AppRole, readonly WorkspaceSection[]> = {
  ADMIN: [
    "dashboard",
    "inventory",
    "assignments",
    "incidents",
    "maintenance",
    "team",
    "references",
    "trash",
    "settings",
    "reports",
    "notifications",
    "help",
    "profile",
  ],
  RESPONSABLE: [
    "dashboard",
    "reports",
    "inventory",
    "assignments",
    "incidents",
    "trash",
    "notifications",
    "help",
    "profile",
  ],
  SUPERVISEUR: [
    "dashboard",
    "reports",
    "inventory",
    "assignments",
    "incidents",
    "trash",
    "notifications",
    "help",
    "profile",
  ],
  AGENT: ["inventory", "assignments", "incidents", "trash", "notifications", "help", "profile"],
  TECHNICIEN: ["inventory", "incidents", "maintenance", "trash", "notifications", "help", "profile"],
};

function isAppRole(role: string | null | undefined): role is AppRole {
  return APP_ROLES.some((candidate) => candidate === role);
}

export function canAccessSection(
  role: string | null | undefined,
  section: WorkspaceSection,
): boolean {
  return isAppRole(role) && sectionsByRole[role].includes(section);
}

export function defaultPathForRole(role: string): string {
  if (role === "AGENT") return "/assignments";
  if (role === "TECHNICIEN") return "/maintenance";
  return "/";
}
