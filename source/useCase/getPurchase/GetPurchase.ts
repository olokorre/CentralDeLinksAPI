import NotFoundError from "../../domain/error/NotFoundError";
import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import GetPurchaseInput from "./GetPurchaseInput";
import GetPurchaseOutput from "./GetPurchaseOutput";

export default class GetPurchase {

    constructor(readonly repositoryFactory: RepositoryFactory) {
    }

    async execute(input: GetPurchaseInput): Promise<GetPurchaseOutput> {
        const paymentRepository = this.repositoryFactory.createPaymentRepository();
        const payment = await paymentRepository.findById(input.paymentId);
        if (payment.userId !== input.userId) throw new NotFoundError("Pagamento não encontrado");
        return {
            status: payment.status,
            brCode: payment.brCode,
            brCodeBase64: payment.brCodeBase64,
            paidAt: payment.paidAt ? payment.paidAt.toISOString() : null
        };
    }

}
