import Link from "next/link";
import { Icon, type IconName } from "@/components/icon";

const modules: { title: string; text: string; icon: IconName }[] = [
  {
    title: "Inventaire",
    text: "Fiches, catégories, emplacements et état réel du parc.",
    icon: "box",
  },
  {
    title: "Affectations",
    text: "Qui détient quoi, et quand le matériel est restitué.",
    icon: "assignment",
  },
  {
    title: "Incidents",
    text: "Déclaration, diagnostic et suivi jusqu’à la clôture.",
    icon: "warning",
  },
  {
    title: "Maintenance",
    text: "Interventions planifiées, en cours et coûts de réparation.",
    icon: "tools",
  },
];

export function GuestAccess({ sectionTitle }: { sectionTitle: string }) {
  return (
    <section className="guest-access">
      <div className="guest-hero">
        <p className="guest-kicker">PEEX Inventory · accès réservé</p>
        <h1>Connectez-vous pour ouvrir votre espace.</h1>
        <p>
          Cette page, {sectionTitle.toLowerCase()}, fait partie de la gestion
          du patrimoine matériel de PEEX Exchange. Votre compte détermine les
          modules que vous pouvez consulter et modifier.
        </p>
        <Link className="primary-button guest-login" href="/login">
          Se connecter
          <Icon name="arrow" size={16} />
        </Link>
      </div>
      <div className="guest-modules" aria-label="Modules de la plateforme">
        {modules.map((module) => (
          <article className="guest-module" key={module.title}>
            <span className="guest-module-icon">
              <Icon name={module.icon} size={18} />
            </span>
            <h2>{module.title}</h2>
            <p>{module.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
