export default class Entitlement {

    constructor(
        readonly id: string,
        readonly userId: string,
        readonly featureKey: string,
        readonly source: string,
        readonly paymentId: string | null,
        readonly grantedAt: Date,
        readonly revokedAt: Date | null
    ) {}

}
