import Payment from "../../domain/entity/Payment";
import NotFoundError from "../../domain/error/NotFoundError";
import ValidationError from "../../domain/error/ValidationError";
import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import RefundPurchaseInput from "./RefundPurchaseInput";
import RefundPurchaseOutput from "./RefundPurchaseOutput";

const REFUND_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

export default class RefundPurchase {

    constructor(readonly repositoryFactory: RepositoryFactory) {
    }

    async execute(input: RefundPurchaseInput): Promise<RefundPurchaseOutput> {
        const paymentRepository = this.repositoryFactory.createPaymentRepository();
        const payment = await paymentRepository.findById(input.paymentId);
        if (payment.userId !== input.userId) throw new NotFoundError("Pagamento não encontrado");
        if (!payment.paidAt) throw new ValidationError("Pagamento não está pago");
        if (Date.now() - payment.paidAt.getTime() > REFUND_WINDOW_MS) {
            throw new ValidationError("Prazo de reembolso de 7 dias expirado");
        }
        const updatedPayment = new Payment(
            payment.id,
            payment.userId,
            payment.featureKey,
            payment.amountCents,
            payment.method,
            payment.provider,
            payment.providerChargeId,
            payment.externalId,
            "REFUNDED",
            payment.brCode,
            payment.brCodeBase64,
            payment.expiresAt,
            payment.paidAt,
            payment.createdAt,
            new Date()
        );
        await paymentRepository.update(updatedPayment);
        const entitlementRepository = this.repositoryFactory.createEntitlementRepository();
        await entitlementRepository.revokeByPayment(payment.id);
        return { status: "REFUNDED" };
    }

}
