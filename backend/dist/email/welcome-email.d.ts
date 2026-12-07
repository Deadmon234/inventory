type WelcomeEmailOptions = {
    kind: 'EMPLOYEE' | 'STAGIAIRE';
    recipientName: string;
    referenceCode: string;
    frontendUrl: string;
} | {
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
    action?: {
        label: string;
        url: string;
    };
};
export type WelcomeEmailContent = {
    subject: string;
    text: string;
    html: string;
};
export declare function getRoleDisplayLabel(role: string): string;
export declare function createBrandedEmail({ frontendUrl, title, greeting, paragraphs, action, }: BrandedEmailOptions): Pick<WelcomeEmailContent, 'text' | 'html'>;
export declare function createWelcomeEmail(options: WelcomeEmailOptions): WelcomeEmailContent;
export {};
