var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { BadRequestException, BadGatewayException, GatewayTimeoutException, Injectable, ServiceUnavailableException, } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
const DEFAULT_MODEL = 'gpt-4.1-mini';
const MAX_HISTORY_MESSAGES = 10;
const instructions = `Tu es l’assistant d’utilisation de PEEX Inventory. Réponds en français, de façon claire, pratique et concise.

Tu aides uniquement à comprendre les fonctionnalités documentées ci-dessous. N’invente jamais de données, de règles ou de résultats et signale clairement toute incertitude. Tu ne peux ni consulter les enregistrements de la plateforme, ni vérifier l’état d’un équipement ou d’une demande, ni exécuter une action. Pour ces demandes, explique à l’utilisateur dans quel module vérifier ou agir. Ne demande pas de mot de passe, de jeton ou d’autre donnée confidentielle.

Guide vérifié de la plateforme :
- Inventaire : tous les utilisateurs connectés peuvent consulter les équipements. ADMIN peut créer, modifier, archiver et restaurer un équipement. Pour en créer un, ouvrir Inventaire puis « Ajouter un équipement »; le nom et la catégorie sont requis et le code est attribué automatiquement.
- Affectations : ADMIN, RESPONSABLE, SUPERVISEUR et AGENT peuvent gérer les affectations. Depuis Affectations, créer une affectation en choisissant un équipement disponible et un bénéficiaire; la restitution clôt l’affectation active.
- Incidents : tous les rôles connectés peuvent déclarer et suivre un incident. Depuis Incidents, déclarer l’incident en indiquant l’équipement, le type de problème et sa description. ADMIN attribue le technicien; ADMIN ou le technicien attribué peut faire évoluer le statut.
- Maintenance : ADMIN et TECHNICIEN gèrent les interventions; un technicien ne voit et ne modifie que celles qui lui sont attribuées.
- Tableau de bord et Rapports : accessibles à ADMIN, RESPONSABLE et SUPERVISEUR. Les rapports filtrent par période, département, emplacement et catégorie et s’exportent en CSV ou PDF.
- Notifications : la cloche du bandeau et la page Notifications présentent les messages du compte connecté.
- Utilisateurs, Références, Paramètres et Corbeille : les actions disponibles dépendent du rôle; la gestion des utilisateurs, références et paramètres est réservée à ADMIN.
- La page Besoin d’aide présente aussi des réponses aux questions fréquentes.`;
function isRecord(value) {
    return typeof value === 'object' && value !== null;
}
function extractResponseText(payload) {
    if (!isRecord(payload))
        return null;
    if (typeof payload.output_text === 'string') {
        return payload.output_text.trim() || null;
    }
    if (!Array.isArray(payload.output))
        return null;
    const text = payload.output
        .flatMap((item) => isRecord(item) && Array.isArray(item.content) ? item.content : [])
        .filter((part) => isRecord(part) && part.type === 'output_text')
        .map((part) => (typeof part.text === 'string' ? part.text : ''))
        .filter(Boolean)
        .join('\n')
        .trim();
    return text || null;
}
let AssistantService = class AssistantService {
    config;
    constructor(config) {
        this.config = config;
    }
    async reply(input) {
        const apiKey = this.config.get('OPENAI_API_KEY')?.trim();
        if (!apiKey) {
            throw new ServiceUnavailableException('L’assistant IA n’est pas configuré. Contactez un administrateur.');
        }
        const message = input.message.trim();
        if (!message) {
            throw new BadRequestException('La question ne peut pas être vide.');
        }
        const history = (input.history ?? [])
            .slice(-MAX_HISTORY_MESSAGES)
            .map(({ role, content }) => ({
            role,
            content: content.slice(0, 2000),
        }));
        const conversation = [
            ...history,
            { role: 'user', content: message },
        ];
        const model = this.config.get('OPENAI_MODEL')?.trim() || DEFAULT_MODEL;
        let response;
        try {
            response = await fetch('https://api.openai.com/v1/responses', {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                },
                body: JSON.stringify({
                    model,
                    instructions,
                    input: conversation,
                    max_output_tokens: 700,
                    store: false,
                }),
                signal: AbortSignal.timeout(30_000),
            });
        }
        catch (error) {
            if (error instanceof Error && error.name === 'TimeoutError') {
                throw new GatewayTimeoutException('OpenAI met trop de temps à répondre. Réessayez dans un instant.');
            }
            throw new BadGatewayException('Le service OpenAI est inaccessible. Réessayez dans un instant.');
        }
        if (response.status === 401 || response.status === 403) {
            throw new ServiceUnavailableException('La configuration OpenAI est refusée. Vérifiez la clé API et le modèle configuré.');
        }
        if (response.status === 429) {
            throw new ServiceUnavailableException('Le quota OpenAI est temporairement indisponible.');
        }
        if (!response.ok) {
            throw new BadGatewayException(`OpenAI n’a pas pu répondre (HTTP ${response.status}).`);
        }
        let payload;
        try {
            payload = await response.json();
        }
        catch {
            throw new BadGatewayException('OpenAI a renvoyé une réponse illisible. Réessayez dans un instant.');
        }
        const answer = extractResponseText(payload);
        if (!answer) {
            throw new BadGatewayException('OpenAI n’a pas renvoyé de réponse textuelle exploitable.');
        }
        return { answer };
    }
};
AssistantService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [ConfigService])
], AssistantService);
export { AssistantService };
//# sourceMappingURL=assistant.service.js.map