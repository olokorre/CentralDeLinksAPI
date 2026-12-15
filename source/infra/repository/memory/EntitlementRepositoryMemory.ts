import { v4 as uuid } from "uuid";

import Entitlement from "../../../domain/entity/Entitlement";
import EntitlementRepository from "../../../domain/repository/EntitlementRepository";

export default class EntitlementRepositoryMemory implements EntitlementRepository {

    private entitlements: Entitlement[];

    constructor() {
        this.entitlements = [];
    }

    async grant(userId: string, featureKey: string, paymentId: string | null, source: string = "purchase"): Promise<void> {
        const exists = this.entitlements.find(entitlement =>
            entitlement.userId === userId &&
            entitlement.featureKey === featureKey &&
            entitlement.paymentId === paymentId &&
            entitlement.revokedAt === null
        );
        if (exists) return;
        this.entitlements.push(new Entitlement(
            uuid(),
            userId,
            featureKey,
            source,
            paymentId,
            new Date(),
            null
        ));
    }

    async grantMany(userId: string, featureKeys: string[], paymentId: string | null, source: string = "purchase"): Promise<void> {
        for (const featureKey of featureKeys) {
            await this.grant(userId, featureKey, paymentId, source);
        }
    }

    async hasActive(userId: string, featureKey: string): Promise<boolean> {
        return this.entitlements.some(entitlement =>
            entitlement.userId === userId &&
            entitlement.featureKey === featureKey &&
            entitlement.revokedAt === null
        );
    }

    async listActiveByUser(userId: string): Promise<Entitlement[]> {
        return this.entitlements
            .filter(entitlement => entitlement.userId === userId && entitlement.revokedAt === null)
            .sort((first, second) => first.grantedAt.getTime() - second.grantedAt.getTime());
    }

    async revokeByPayment(paymentId: string): Promise<void> {
        for (let index = 0; index < this.entitlements.length; index++) {
            const entitlement = this.entitlements[index];
            if (entitlement.paymentId !== paymentId || entitlement.revokedAt !== null) continue;
            this.entitlements[index] = new Entitlement(
                entitlement.id,
                entitlement.userId,
                entitlement.featureKey,
                entitlement.source,
                entitlement.paymentId,
                entitlement.grantedAt,
                new Date()
            );
        }
    }

}
