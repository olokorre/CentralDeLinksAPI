import Entitlement from "../entity/Entitlement";

export default interface EntitlementRepository {

    grant(userId: string, featureKey: string, paymentId: string | null, source?: string): Promise<void>;
    grantMany(userId: string, featureKeys: string[], paymentId: string | null, source?: string): Promise<void>;
    hasActive(userId: string, featureKey: string): Promise<boolean>;
    listActiveByUser(userId: string): Promise<Entitlement[]>;
    revokeByPayment(paymentId: string): Promise<void>;

}
