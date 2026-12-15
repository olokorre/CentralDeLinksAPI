import Payment from "../entity/Payment";

export default interface PaymentRepository {

    create(payment: Payment): Promise<void>;
    update(payment: Payment): Promise<void>;
    findById(id: string): Promise<Payment>;
    findByExternalId(externalId: string): Promise<Payment>;
    listByUser(userId: string): Promise<Payment[]>;
    saveEvent(eventId: string, event: string, payload: string): Promise<boolean>;
    markEventProcessed(eventId: string): Promise<void>;

}
