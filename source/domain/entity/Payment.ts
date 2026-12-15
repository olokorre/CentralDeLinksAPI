export default class Payment {

    constructor(
        readonly id: string,
        readonly userId: string,
        readonly featureKey: string,
        readonly amountCents: number,
        readonly method: string,
        readonly provider: string,
        readonly providerChargeId: string | null,
        readonly externalId: string,
        readonly status: string,
        readonly brCode: string | null,
        readonly brCodeBase64: string | null,
        readonly expiresAt: Date | null,
        readonly paidAt: Date | null,
        readonly createdAt: Date,
        readonly updatedAt: Date
    ) {}

}
