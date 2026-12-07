var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var EmailOutboxService_1;
import { Injectable, Logger, } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { EmailService } from './email.service.js';
const BATCH_SIZE = 10;
const MAX_ATTEMPTS = 5;
const POLL_INTERVAL_MS = 15_000;
const LOCK_TIMEOUT_MS = 5 * 60_000;
let EmailOutboxService = EmailOutboxService_1 = class EmailOutboxService {
    prisma;
    email;
    logger = new Logger(EmailOutboxService_1.name);
    timer;
    processing = false;
    constructor(prisma, email) {
        this.prisma = prisma;
        this.email = email;
    }
    onModuleInit() {
        if (!this.email.isConfigured) {
            this.logger.warn('SMTP is not configured; queued emails will remain pending.');
            return;
        }
        void this.processPending();
        this.timer = setInterval(() => {
            void this.processPending();
        }, POLL_INTERVAL_MS);
        this.timer.unref();
    }
    onModuleDestroy() {
        if (this.timer)
            clearInterval(this.timer);
    }
    async enqueue(transaction, messages) {
        if (messages.length === 0)
            return;
        await transaction.emailOutbox.createMany({
            data: messages,
            skipDuplicates: true,
        });
    }
    async processPending() {
        if (!this.email.isConfigured || this.processing)
            return;
        this.processing = true;
        try {
            const now = new Date();
            const staleBefore = new Date(now.getTime() - LOCK_TIMEOUT_MS);
            const messages = await this.prisma.emailOutbox.findMany({
                where: {
                    OR: [
                        { status: 'PENDING', nextAttemptAt: { lte: now } },
                        { status: 'PROCESSING', lockedAt: { lt: staleBefore } },
                    ],
                },
                orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
                take: BATCH_SIZE,
            });
            for (const message of messages) {
                const claimed = await this.prisma.emailOutbox.updateMany({
                    where: {
                        id: message.id,
                        OR: [
                            { status: 'PENDING', nextAttemptAt: { lte: now } },
                            { status: 'PROCESSING', lockedAt: { lt: staleBefore } },
                        ],
                    },
                    data: {
                        status: 'PROCESSING',
                        lockedAt: now,
                        attempts: { increment: 1 },
                    },
                });
                if (claimed.count !== 1)
                    continue;
                if (message.purpose === 'PASSWORD_RESET' ||
                    message.purpose === 'ACCOUNT_SETUP') {
                    if (!message.userId) {
                        await this.prisma.emailOutbox.update({
                            where: { id: message.id },
                            data: {
                                status: 'FAILED',
                                lockedAt: null,
                                lastError: 'PASSWORD_RESET_LINK_EXPIRED',
                            },
                        });
                        continue;
                    }
                    const resetToken = await this.prisma.passwordResetToken.findUnique({
                        where: { userId: message.userId },
                        select: { tokenHash: true, expiresAt: true },
                    });
                    if (!resetToken ||
                        resetToken.expiresAt <= new Date() ||
                        message.deduplicationKey !==
                            `${message.purpose}:${resetToken.tokenHash}`) {
                        await this.prisma.emailOutbox.update({
                            where: { id: message.id },
                            data: {
                                status: 'FAILED',
                                lockedAt: null,
                                lastError: 'PASSWORD_RESET_LINK_EXPIRED',
                            },
                        });
                        continue;
                    }
                }
                try {
                    if (message.html) {
                        await this.email.send(message.recipient, message.subject, message.text, message.html);
                    }
                    else {
                        await this.email.send(message.recipient, message.subject, message.text);
                    }
                    await this.prisma.emailOutbox.update({
                        where: { id: message.id },
                        data: {
                            status: 'SENT',
                            sentAt: new Date(),
                            lockedAt: null,
                            lastError: null,
                        },
                    });
                }
                catch (cause) {
                    const attempts = message.attempts + 1;
                    const retryDelayMs = Math.min(2 ** attempts * 60_000, 60 * 60_000);
                    await this.prisma.emailOutbox.update({
                        where: { id: message.id },
                        data: {
                            status: attempts >= MAX_ATTEMPTS ? 'FAILED' : 'PENDING',
                            nextAttemptAt: new Date(Date.now() + retryDelayMs),
                            lockedAt: null,
                            lastError: 'SMTP_DELIVERY_FAILED',
                        },
                    });
                    this.logger.error(`Email outbox item ${message.id} failed on attempt ${attempts}: ${cause instanceof Error ? cause.message : String(cause)}`);
                }
            }
        }
        catch (cause) {
            this.logger.error(`Unable to process the email outbox: ${cause instanceof Error ? cause.message : String(cause)}`);
        }
        finally {
            this.processing = false;
        }
    }
};
EmailOutboxService = EmailOutboxService_1 = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [PrismaService,
        EmailService])
], EmailOutboxService);
export { EmailOutboxService };
//# sourceMappingURL=email-outbox.service.js.map