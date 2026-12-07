"use client";

import { useState } from "react";
import { Icon } from "@/components/icon";

// Contient les réponses courtes aux questions fréquentes des utilisateurs.
const questions = [
  { question: "Comment ajouter un nouvel équipement ?", answer: "Un administrateur ouvre Inventaire, puis « Ajouter un équipement ». La fiche est enregistrée dans la base et reste consultable par tous les rôles connectés." },
  { question: "Comment affecter un équipement ?", answer: "Depuis Affectations, créez une affectation en choisissant l’équipement disponible et le bénéficiaire : employé, département ou emplacement. La restitution clôture l’affectation active." },
  { question: "Que faire lors d’une panne ?", answer: "Déclarez l’incident depuis Incidents. Un administrateur attribue un technicien, qui fait évoluer le statut jusqu’à la résolution. L’équipement passe automatiquement en défectueux tant que l’incident est ouvert." },
  { question: "Où suivre les rapports et les alertes ?", answer: "Les rôles de pilotage consultent Rapports pour le parc, les incidents, la maintenance et les affectations, puis exportent le résumé en CSV. La cloche en haut de page regroupe les notifications personnelles." },
  { question: "Comment consulter les rôles ?", answer: "Un administrateur ouvre Utilisateurs pour rechercher les comptes et identifier les rôles ADMIN, RESPONSABLE, SUPERVISEUR, AGENT ou TECHNICIEN." },
];

// Affiche les réponses FAQ avec une seule entrée dépliée à la fois.
export default function HelpContent() {
  const [open, setOpen] = useState(0);
  return (
    <div className="dashboard-content management-page">
      {/* Présente le centre d’aide et son objectif. */}
      <section className="help-hero"><div><div className="eyebrow">CENTRE D’AIDE PEEX</div><h1>Comment pouvons-nous vous aider ?</h1><p>Retrouvez les réponses essentielles à l’utilisation de la plateforme.</p></div><div className="help-hero-icon"><Icon name="tools" size={30} /></div></section>
      {/* Chaque question ouvre ou referme sa réponse correspondante. */}
      <section className="panel help-panel">
        <div className="inventory-panel-heading"><div><h2>Questions fréquentes</h2><p>Guides rapides pour les opérations courantes.</p></div></div>
        <div className="faq-list">
          {questions.map((item, index) => (
            <article className={`faq-item${open === index ? " faq-item-open" : ""}`} key={item.question}>
              <button type="button" onClick={() => setOpen(open === index ? -1 : index)} aria-expanded={open === index}><span>{item.question}</span><Icon name="chevron" size={16} /></button>
              {open === index && <p>{item.answer}</p>}
            </article>
          ))}
        </div>
      </section>
      {/* Propose un contact direct lorsque la FAQ ne suffit pas. */}
      <section className="help-contact"><div className="help-mark">?</div><div><strong>Besoin d’une assistance personnalisée ?</strong><span>Contactez l’équipe informatique PEEX.</span></div><a className="text-link" href="mailto:support@peex.example">Écrire au support <Icon name="arrow" size={15} /></a></section>
    </div>
  );
}
