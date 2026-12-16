type WelcomeEmailOptions = {
    kind: 'EMPLOYEE' | 'STAGIAIRE';
    recipientName: string;
    referenceCode: string;
    frontendUrl: string;
    departmentName?: string;
    position?: string;
    phone?: string;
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
    details?: {
        label: string;
        value: string;
    }[];
    closingParagraphs?: string[];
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
export declare function createBrandedEmail({ frontendUrl, title, greeting, paragraphs, details, closingParagraphs, action, }: BrandedEmailOptions): Pick<WelcomeEmailContent, 'text' | 'html'>;
export declare function createWelcomeEmail(options: WelcomeEmailOptions): WelcomeEmailContent;
export {};
