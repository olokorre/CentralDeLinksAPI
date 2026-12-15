import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import ListPurchasesInput from "./ListPurchasesInput";
import ListPurchasesOutput from "./ListPurchasesOutput";

export default class ListPurchases {

    constructor(readonly repositoryFactory: RepositoryFactory) {
    }

    async execute(input: ListPurchasesInput): Promise<ListPurchasesOutput> {
        const entitlementRepository = this.repositoryFactory.createEntitlementRepository();
        const paymentRepository = this.repositoryFactory.createPaymentRepository();
        const [entitlements, payments] = await Promise.all([
            entitlementRepository.listActiveByUser(input.userId),
            paymentRepository.listByUser(input.userId)
        ]);
        return {
            items: entitlements.map(entitlement => ({
                featureKey: entitlement.featureKey,
                grantedAt: entitlement.grantedAt.toISOString()
            })),
            payments: payments.map(payment => ({
                id: payment.id,
                featureKey: payment.featureKey,
                amountCents: payment.amountCents,
                status: payment.status,
                paidAt: payment.paidAt ? payment.paidAt.toISOString() : null,
                createdAt: payment.createdAt.toISOString()
            }))
        };
    }

}
