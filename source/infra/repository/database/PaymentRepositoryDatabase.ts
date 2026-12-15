import Payment from "../../../domain/entity/Payment";
import PaymentRepository from "../../../domain/repository/PaymentRepository";
import NotFoundError from "../../../domain/error/NotFoundError";
import Connection from "../../database/Connection";

interface DataPayment {

    id: string;
    user_id: string;
    feature_key: string;
    amount_cents: number;
    method: string;
    provider: string;
    provider_charge_id: string | null;
    external_id: string;
    status: string;
    br_code: string | null;
    br_code_base64: string | null;
    expires_at: Date | null;
    paid_at: Date | null;
    created_at: Date;
    updated_at: Date;

}

export default class PaymentRepositoryDatabase implements PaymentRepository {

    constructor(protected connection: Connection) {
    }

    async create(payment: Payment): Promise<void> {
        await this.connection.execute(
            `insert into public.payment (id, user_id, feature_key, amount_cents, method, provider, provider_charge_id, external_id, status, br_code, br_code_base64, expires_at, paid_at, created_at, updated_at)
             values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
            [
                payment.id,
                payment.userId,
                payment.featureKey,
                payment.amountCents,
                payment.method,
                payment.provider,
                payment.providerChargeId,
                payment.externalId,
                payment.status,
                payment.brCode,
                payment.brCodeBase64,
                payment.expiresAt,
                payment.paidAt,
                payment.createdAt,
                payment.updatedAt
            ]
        );
    }

    async update(payment: Payment): Promise<void> {
        await this.connection.execute(
            `update public.payment
             set provider_charge_id = $2, status = $3, br_code = $4, br_code_base64 = $5, expires_at = $6, paid_at = $7, updated_at = now()
             where id = $1`,
            [
                payment.id,
                payment.providerChargeId,
                payment.status,
                payment.brCode,
                payment.brCodeBase64,
                payment.expiresAt,
                payment.paidAt
            ]
        );
    }

    async findById(id: string): Promise<Payment> {
        const [dataPayment] = await this.connection.execute("select * from public.payment where id = $1", [id]);
        if (!dataPayment) throw new NotFoundError("Pagamento não encontrado");
        return this.mount(dataPayment);
    }

    async findByExternalId(externalId: string): Promise<Payment> {
        const [dataPayment] = await this.connection.execute("select * from public.payment where external_id = $1", [externalId]);
        if (!dataPayment) throw new NotFoundError("Pagamento não encontrado");
        return this.mount(dataPayment);
    }

    async listByUser(userId: string): Promise<Payment[]> {
        const dataPayments = await this.connection.execute(
            "select * from public.payment where user_id = $1 order by created_at desc",
            [userId]
        );
        return dataPayments.map(dataPayment => this.mount(dataPayment));
    }

    async saveEvent(eventId: string, event: string, payload: string): Promise<boolean> {
        const result = await this.connection.execute(
            `insert into public.payment_event (event_id, event, payload) values ($1, $2, $3)
             on conflict (event_id) do update set received_at = now()
             where public.payment_event.processed_at is null
             returning event_id`,
            [eventId, event, payload]
        );
        return result.length > 0;
    }

    async markEventProcessed(eventId: string): Promise<void> {
        await this.connection.execute(
            "update public.payment_event set processed_at = now() where event_id = $1",
            [eventId]
        );
    }

    protected mount(dataPayment: DataPayment): Payment {
        const {
            id, user_id, feature_key, amount_cents, method, provider,
            provider_charge_id, external_id, status, br_code, br_code_base64,
            expires_at, paid_at, created_at, updated_at
        } = dataPayment;
        return new Payment(
            id,
            user_id,
            feature_key,
            amount_cents,
            method,
            provider,
            provider_charge_id,
            external_id,
            status,
            br_code,
            br_code_base64,
            expires_at ? new Date(expires_at) : null,
            paid_at ? new Date(paid_at) : null,
            new Date(created_at),
            new Date(updated_at)
        );
    }

}
