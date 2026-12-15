import { createHmac, timingSafeEqual } from "crypto";

import Payment from "../../domain/entity/Payment";
import NotFoundError from "../../domain/error/NotFoundError";
import PaymentGatewayError from "../../domain/error/PaymentGatewayError";
import ValidationError from "../../domain/error/ValidationError";
import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import { PACK_FOUNDER_FEATURES } from "../../domain/store/Catalog";
import AbacatePayGateway, { PaymentGateway } from "../../infra/gateway/AbacatePayGateway";
import ProcessAbacateWebhookInput from "./ProcessAbacateWebhookInput";
import ProcessAbacateWebhookOutput from "./ProcessAbacateWebhookOutput";

function safeEqual(first: string, second: string): boolean {
    const firstBuffer = Buffer.from(first);
    const secondBuffer = Buffer.from(second);
    if (firstBuffer.length !== secondBuffer.length) return false;
    return timingSafeEqual(firstBuffer, secondBuffer);
}

export default class ProcessAbacateWebhook {

    constructor(
        readonly repositoryFactory: RepositoryFactory,
        readonly gateway: PaymentGateway = new AbacatePayGateway()
    ) {
    }

    async execute(input: ProcessAbacateWebhookInput): Promise<ProcessAbacateWebhookOutput> {
        const webhookSecret = process.env.ABACATEPAY_WEBHOOK_SECRET;
        if (!webhookSecret) throw new PaymentGatewayError("ABACATEPAY_WEBHOOK_SECRET não configurado");
        if (!safeEqual(input.webhookSecret ?? "", webhookSecret)) {
            throw new ValidationError("webhookSecret inválido");
        }

        const rawBody = input.rawBody ?? Buffer.from("");
        const publicKey = process.env.ABACATEPAY_PUBLIC_KEY ?? "";
        const expectedSignature = createHmac("sha256", publicKey).update(rawBody).digest("base64");
        if (!input.signature || !safeEqual(input.signature, expectedSignature)) {
            throw new ValidationError("assinatura inválida");
        }

        let payload: any;
        try {
            payload = JSON.parse(rawBody.toString("utf8"));
        } catch {
            throw new ValidationError("payload inválido");
        }
        if (!payload || typeof payload !== "object") throw new ValidationError("payload inválido");

        const eventId = payload.id;
        if (!eventId) throw new ValidationError("evento sem id");

        const paymentRepository = this.repositoryFactory.createPaymentRepository();
        const inserted = await paymentRepository.saveEvent(eventId, payload.event ?? "", rawBody.toString("utf8"));
        if (!inserted) return { ignored: true };

        const data = payload.data ?? {};
        const transparent = data.transparent ?? data;
        const externalId = transparent.externalId;

        // A conta da AbacatePay e compartilhada com o Ponto Turno: so os
        // eventos cujo externalId comeca com "cdlink:" sao nossos.
        if (typeof externalId !== "string" || !externalId.startsWith("cdlink:")) {
            await paymentRepository.markEventProcessed(eventId);
            return { ignored: true };
        }

        if (payload.event !== "transparent.completed") {
            await paymentRepository.markEventProcessed(eventId);
            return { ignored: true };
        }

        let payment: Payment | undefined;
        try {
            payment = await paymentRepository.findByExternalId(externalId);
        } catch (error) {
            if (!(error instanceof NotFoundError)) throw error;
        }
        if (!payment) {
            const metadata = transparent.metadata ?? {};
            if (metadata.paymentId) {
                try {
                    payment = await paymentRepository.findById(metadata.paymentId);
                } catch (error) {
                    if (!(error instanceof NotFoundError)) throw error;
                }
            }
        }
        if (!payment) {
            await paymentRepository.markEventProcessed(eventId);
            return { ignored: true };
        }

        if (payment.status === "REFUNDED") {
            await paymentRepository.markEventProcessed(eventId);
            return { ignored: true };
        }

        const rawPaid = transparent.paidAmount ?? transparent.amount;
        if (rawPaid !== undefined && rawPaid !== null) {
            const paidAmount = Number(rawPaid);
            if (!Number.isNaN(paidAmount) && paidAmount < payment.amountCents) {
                await paymentRepository.markEventProcessed(eventId);
                return { ignored: true };
            }
        }

        if (payment.status === "PENDING") {
            if (!payment.providerChargeId) return { ignored: true };
            // Confirma na fonte da verdade. Se a AbacatePay estiver fora do ar,
            // o erro sobe de proposito e o evento continua pendente para o
            // reenvio (nao marcamos como processado).
            const check = await this.gateway.checkTransparent(payment.providerChargeId);
            if (check.status !== "PAID") return { ignored: true };
            const now = new Date();
            payment = new Payment(
                payment.id,
                payment.userId,
                payment.featureKey,
                payment.amountCents,
                payment.method,
                payment.provider,
                payment.providerChargeId,
                payment.externalId,
                "PAID",
                payment.brCode,
                payment.brCodeBase64,
                payment.expiresAt,
                now,
                payment.createdAt,
                now
            );
            await paymentRepository.update(payment);
        }

        const featureKeys = payment.featureKey === "pack:founder"
            ? [...PACK_FOUNDER_FEATURES, payment.featureKey]
            : [payment.featureKey];
        const entitlementRepository = this.repositoryFactory.createEntitlementRepository();
        await entitlementRepository.grantMany(payment.userId, featureKeys, payment.id);

        await paymentRepository.markEventProcessed(eventId);
        return { processed: true, paymentId: payment.id };
    }

}
