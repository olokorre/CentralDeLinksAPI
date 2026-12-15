import { v4 as uuid } from "uuid";

import Payment from "../../domain/entity/Payment";
import ValidationError from "../../domain/error/ValidationError";
import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import { findCatalogItem, isCoveredByFounder } from "../../domain/store/Catalog";
import AbacatePayGateway, { PaymentGateway } from "../../infra/gateway/AbacatePayGateway";
import CheckoutInput from "./CheckoutInput";
import CheckoutOutput from "./CheckoutOutput";

export default class Checkout {

    constructor(
        readonly repositoryFactory: RepositoryFactory,
        readonly gateway: PaymentGateway = new AbacatePayGateway()
    ) {
    }

    async execute(input: CheckoutInput): Promise<CheckoutOutput> {
        const item = findCatalogItem(input.featureKey);
        if (!item) throw new ValidationError("Item não encontrado");

        const entitlementRepository = this.repositoryFactory.createEntitlementRepository();
        const hasFounder = await entitlementRepository.hasActive(input.user.id, "pack:founder");
        const owned = await entitlementRepository.hasActive(input.user.id, item.featureKey)
            || (hasFounder && isCoveredByFounder(item.featureKey));
        if (owned) throw new ValidationError("Você já tem este item");

        const paymentRepository = this.repositoryFactory.createPaymentRepository();
        const id = uuid();
        const externalId = "cdlink:" + id;
        const now = new Date();
        const payment = new Payment(
            id,
            input.user.id,
            item.featureKey,
            item.priceCents,
            "PIX",
            "abacatepay",
            null,
            externalId,
            "PENDING",
            null,
            null,
            null,
            null,
            now,
            now
        );
        await paymentRepository.create(payment);

        const data = await this.gateway.createTransparentPix(
            item.priceCents,
            item.title,
            externalId,
            { paymentId: payment.id, featureKey: item.featureKey, app: "cdlink" }
        );

        const updatedPayment = new Payment(
            payment.id,
            payment.userId,
            payment.featureKey,
            payment.amountCents,
            payment.method,
            payment.provider,
            data.id,
            payment.externalId,
            data.status ?? "PENDING",
            data.brCode ?? null,
            data.brCodeBase64 ?? null,
            data.expiresAt ? new Date(data.expiresAt) : null,
            payment.paidAt,
            payment.createdAt,
            new Date()
        );
        await paymentRepository.update(updatedPayment);

        return {
            paymentId: updatedPayment.id,
            brCode: updatedPayment.brCode,
            brCodeBase64: updatedPayment.brCodeBase64,
            amountCents: updatedPayment.amountCents,
            expiresAt: updatedPayment.expiresAt ? updatedPayment.expiresAt.toISOString() : null
        };
    }

}
