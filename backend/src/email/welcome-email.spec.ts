import { createWelcomeEmail } from './welcome-email.js';

describe('createWelcomeEmail', () => {
  it('brands trainee email and escapes employee-provided content', () => {
    const content = createWelcomeEmail({
      kind: 'STAGIAIRE',
      recipientName: '<Awa>',
      referenceCode: 'STG-001',
      frontendUrl: 'https://inventory.example.test',
    });

    expect(content.subject).toContain('stagiaire');
    expect(content.text).toContain('STG-001');
    expect(content.html).toContain('src="https://inventory.example.test/peexit_logo.jpg"');
    expect(content.html).toContain('color:#0c6047');
    expect(content.html).toContain('Bonjour &lt;Awa&gt;');
    expect(content.html).not.toContain('Bonjour <Awa>');
  });

  it('provides a one-time password setup link without sending a password', () => {
    const content = createWelcomeEmail({
      kind: 'USER',
      role: 'AGENT',
      frontendUrl: 'https://inventory.example.test',
      setupUrl: 'https://inventory.example.test/reset-password?token=secure-token',
    });

    expect(content.text).toContain('Agent');
    expect(content.text).toContain('https://inventory.example.test/reset-password?token=secure-token');
    expect(content.text).toContain('aucun mot de passe n’est envoyé');
    expect(content.html).toContain('Créer mon mot de passe');
    expect(content.html).toContain('#dce96b');
  });
});
