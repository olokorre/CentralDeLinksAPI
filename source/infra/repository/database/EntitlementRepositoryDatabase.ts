import { v4 as uuid } from "uuid";

import Entitlement from "../../../domain/entity/Entitlement";
import EntitlementRepository from "../../../domain/repository/EntitlementRepository";
import Connection from "../../database/Connection";

interface DataEntitlement {

    id: string;
    user_id: string;
    feature_key: string;
    source: string;
    payment_id: string | null;
    granted_at: Date;
    revoked_at: Date | null;

}

export default class EntitlementRepositoryDatabase implements EntitlementRepository {

    constructor(protected connection: Connection) {
    }

    async grant(userId: string, featureKey: string, paymentId: string | null, source: string = "purchase"): Promise<void> {
        await this.connection.execute(
            "insert into public.entitlement (id, user_id, feature_key, source, payment_id, granted_at) values ($1, $2, $3, $4, $5, now()) on conflict do nothing",
            [uuid(), userId, featureKey, source, paymentId]
        );
    }

    async grantMany(userId: string, featureKeys: string[], paymentId: string | null, source: string = "purchase"): Promise<void> {
        for (const featureKey of featureKeys) {
            await this.grant(userId, featureKey, paymentId, source);
        }
    }

    async hasActive(userId: string, featureKey: string): Promise<boolean> {
        const result = await this.connection.execute(
            "select 1 from public.entitlement where user_id = $1 and feature_key = $2 and revoked_at is null limit 1",
            [userId, featureKey]
        );
        return result.length > 0;
    }

    async listActiveByUser(userId: string): Promise<Entitlement[]> {
        const dataEntitlements = await this.connection.execute(
            "select * from public.entitlement where user_id = $1 and revoked_at is null order by granted_at",
            [userId]
        );
        return dataEntitlements.map(dataEntitlement => this.mount(dataEntitlement));
    }

    async revokeByPayment(paymentId: string): Promise<void> {
        await this.connection.execute(
            "update public.entitlement set revoked_at = now() where payment_id = $1 and revoked_at is null",
            [paymentId]
        );
    }

    protected mount(dataEntitlement: DataEntitlement): Entitlement {
        const { id, user_id, feature_key, source, payment_id, granted_at, revoked_at } = dataEntitlement;
        return new Entitlement(
            id,
            user_id,
            feature_key,
            source,
            payment_id,
            new Date(granted_at),
            revoked_at ? new Date(revoked_at) : null
        );
    }

}
