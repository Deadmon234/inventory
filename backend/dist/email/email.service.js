var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';
let EmailService = class EmailService {
    isConfigured;
    transporter;
    sender;
    replyTo;
    constructor(config) {
        const host = config.get('SMTP_HOST')?.trim();
        const sender = config.get('MAIL_FROM')?.trim();
        const replyTo = config.get('MAIL_REPLY_TO')?.trim();
        const username = config.get('SMTP_USER')?.trim();
        const password = config.get('SMTP_PASSWORD');
        const portValue = config.get('SMTP_PORT') ?? '587';
        const port = Number(portValue);
        if (!Number.isInteger(port) || port < 1 || port > 65535) {
            throw new Error('SMTP_PORT must be an integer between 1 and 65535.');
        }
        if (Boolean(username) !== Boolean(password)) {
            throw new Error('SMTP_USER and SMTP_PASSWORD must be set together.');
        }
        this.sender = sender ?? '';
        this.replyTo = replyTo || undefined;
        this.isConfigured = Boolean(host && sender);
        this.transporter =
            host && sender
                ? createTransport({
                    host,
                    port,
                    secure: config.get('SMTP_SECURE') === 'true',
                    ...(username && password
                        ? { auth: { user: username, pass: password } }
                        : {}),
                })
                : null;
    }
    async send(recipient, subject, text, html) {
        if (!this.transporter || !this.isConfigured) {
            throw new Error('SMTP is not configured.');
        }
        await this.transporter.sendMail({
            from: this.sender,
            to: recipient,
            subject,
            text,
            ...(html ? { html } : {}),
            ...(this.replyTo ? { replyTo: this.replyTo } : {}),
        });
    }
};
EmailService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [ConfigService])
], EmailService);
export { EmailService };
//# sourceMappingURL=email.service.js.map