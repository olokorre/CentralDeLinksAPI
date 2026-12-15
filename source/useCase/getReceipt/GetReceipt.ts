import NotFoundError from "../../domain/error/NotFoundError";
import ValidationError from "../../domain/error/ValidationError";
import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import { findCatalogItem } from "../../domain/store/Catalog";
import { buildReceiptPdf } from "../../infra/pdf/ReceiptPdf";
import GetReceiptInput from "./GetReceiptInput";
import GetReceiptOutput from "./GetReceiptOutput";

export default class GetReceipt {

    constructor(readonly repositoryFactory: RepositoryFactory) {
    }

    async execute(input: GetReceiptInput): Promise<GetReceiptOutput> {
        const paymentRepository = this.repositoryFactory.createPaymentRepository();
        const payment = await paymentRepository.findById(input.paymentId);
        if (payment.userId !== input.userId) throw new NotFoundError("Pagamento não encontrado");
        if (payment.status === "PENDING" || payment.status === "EXPIRED") {
            throw new ValidationError("Recibo disponível apenas para pagamentos confirmados");
        }
        let nick: string | null = null;
        try {
            const userRepository = this.repositoryFactory.createUserRepository();
            const user = await userRepository.findById(payment.userId);
            nick = user.nick;
        } catch {
            nick = null;
        }
        const item = findCatalogItem(payment.featureKey);
        const data = buildReceiptPdf({
            paymentId: payment.id,
            status: payment.status,
            paidAt: payment.paidAt ?? payment.createdAt,
            nick,
            itemTitle: item ? item.title : payment.featureKey,
            amountCents: payment.amountCents,
            method: payment.method,
            provider: "AbacatePay",
            transactionId: payment.providerChargeId ?? payment.externalId
        });
        return {
            mime: "application/pdf",
            data,
            filename: `recibo-${payment.id}.pdf`,
            etag: `${payment.id}-${payment.updatedAt.getTime()}`
        };
    }

}
