type WelcomeEmailOptions =
  | {
      kind: 'EMPLOYEE' | 'STAGIAIRE';
      recipientName: string;
      referenceCode: string;
      frontendUrl: string;
    }
  | {
      kind: 'USER';
      role: string;
      frontendUrl: string;
      setupUrl: string;
    };

type BrandedEmailOptions = {
  frontendUrl: string;
  title: string;
  greeting: string;
  paragraphs: string[];
  action?: { label: string; url: string };
};

export type WelcomeEmailContent = {
  subject: string;
  text: string;
  html: string;
};

const roleLabels: Record<string, string> = {
  ADMIN: 'Administrateur',
  RESPONSABLE: 'Responsable',
  SUPERVISEUR: 'Superviseur',
  AGENT: 'Agent',
  TECHNICIEN: 'Technicien',
};

// Convertit un rôle technique en libellé français à insérer dans les e-mails.
export function getRoleDisplayLabel(role: string): string {
  return roleLabels[role] ?? role;
}

// Échappe les valeurs dynamiques avant leur insertion dans le HTML d’e-mail.
function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[character] ?? character,
  );
}

// Construit les versions texte et HTML d’un message au gabarit PEEX.
export function createBrandedEmail({
  frontendUrl,
  title,
  greeting,
  paragraphs,
  action,
}: BrandedEmailOptions): Pick<WelcomeEmailContent, 'text' | 'html'> {
  const logoUrl = new URL('/peexit_logo.jpg', frontendUrl).toString();
  const text = [
    greeting,
    '',
    title,
    '',
    ...paragraphs,
    ...(action ? ['', `${action.label} : ${action.url}`] : []),
    '',
    'PEEX Inventory · Peex Exchange',
  ].join('\n');
  const htmlParagraphs = paragraphs
    .map(
      (paragraph) =>
        `<p style="margin:0 0 16px;color:#34443c;font-size:15px;line-height:1.6">${escapeHtml(paragraph)}</p>`,
    )
    .join('');
  const actionMarkup = action
    ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:26px 0"><tr><td bgcolor="#0c6047" style="border-radius:8px"><a href="${escapeHtml(action.url)}" style="display:inline-block;padding:14px 22px;color:#ffffff;font-size:15px;font-weight:700;text-decoration:none">${escapeHtml(action.label)}</a></td></tr></table>`
    : '';
  const html = `<!doctype html>
<html lang="fr">
  <body style="margin:0;background:#f5f7f5;font-family:Arial,Helvetica,sans-serif">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#f5f7f5">
      <tr><td align="center" style="padding:32px 16px">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#ffffff;border:1px solid #e3ebe6;border-radius:12px;overflow:hidden">
          <tr><td height="7" bgcolor="#dce96b" style="height:7px;font-size:0;line-height:0">&nbsp;</td></tr>
          <tr><td style="padding:24px 32px 18px;background:#ffffff">
            <img src="${escapeHtml(logoUrl)}" width="150" alt="Peex Exchange" style="display:block;width:150px;max-width:100%;height:auto;border:0">
          </td></tr>
          <tr><td style="padding:28px 32px 32px">
            <p style="margin:0 0 8px;color:#78837d;font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase">PEEX INVENTORY</p>
            <h1 style="margin:0 0 22px;color:#0c6047;font-size:26px;line-height:1.25">${escapeHtml(title)}</h1>
            <p style="margin:0 0 16px;color:#17231e;font-size:16px;line-height:1.6">${escapeHtml(greeting)}</p>
            ${htmlParagraphs}
            ${actionMarkup}
            <div style="margin-top:24px;padding:14px 16px;border-left:4px solid #dce96b;background:#f5f8ee;color:#526158;font-size:13px;line-height:1.5">
              Pour toute question, contactez l’administrateur de votre organisation.
            </div>
          </td></tr>
          <tr><td style="padding:18px 32px;background:#f4f8f5;color:#78837d;font-size:12px;line-height:1.5">
            PEEX Inventory · Peex Exchange
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;

  return { text, html };
}

// Prépare le message d’accueil adapté à un compte ou à un profil employé.
export function createWelcomeEmail(
  options: WelcomeEmailOptions,
): WelcomeEmailContent {
  let profile: string;
  switch (options.kind) {
    case 'STAGIAIRE':
      profile = 'stagiaire';
      break;
    case 'EMPLOYEE':
      profile = 'employé';
      break;
    case 'USER':
      profile = `utilisateur · rôle ${getRoleDisplayLabel(options.role)}`;
      break;
  }
  const content =
    options.kind === 'USER'
      ? createBrandedEmail({
          frontendUrl: options.frontendUrl,
          title: 'Bienvenue sur PEEX Inventory',
          greeting: 'Bonjour,',
          paragraphs: [
            `Votre compte utilisateur a été créé avec le rôle ${getRoleDisplayLabel(options.role)}.`,
            'Pour accéder à la plateforme, créez votre mot de passe personnel avec le lien sécurisé ci-dessous. Le lien est à usage unique et expire dans 30 minutes.',
            'Pour protéger votre compte, aucun mot de passe n’est envoyé par e-mail.',
          ],
          action: {
            label: 'Créer mon mot de passe',
            url: options.setupUrl,
          },
        })
      : createBrandedEmail({
          frontendUrl: options.frontendUrl,
          title: 'Bienvenue sur PEEX Inventory',
          greeting: `Bonjour ${options.recipientName},`,
          paragraphs: [
            `Votre profil de ${profile} a été ajouté à PEEX Inventory par un administrateur.`,
            `Votre matricule de référence : ${options.referenceCode}.`,
            'Ce profil ne permet pas à lui seul de se connecter. Contactez votre administrateur si vous avez également besoin d’un compte utilisateur.',
          ],
        });

  return {
    subject: `Bienvenue sur PEEX Inventory — ${profile}`,
    ...content,
  };
}
