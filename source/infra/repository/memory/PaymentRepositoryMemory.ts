import Payment from "../../../domain/entity/Payment";
import PaymentRepository from "../../../domain/repository/PaymentRepository";
import NotFoundError from "../../../domain/error/NotFoundError";

interface PaymentEvent {

    event: string;
    payload: string;
    receivedAt: Date;
    processedAt: Date | null;

}

export default class PaymentRepositoryMemory implements PaymentRepository {

    private payments: Payment[];
    private events: Map<string, PaymentEvent>;

    constructor() {
        this.payments = [];
        this.events = new Map();
    }

    async create(payment: Payment): Promise<void> {
        this.payments.push(payment);
    }

    async update(payment: Payment): Promise<void> {
        const index = this.payments.findIndex(existentPayment => existentPayment.id === payment.id);
        if (index < 0) throw new NotFoundError("Pagamento não encontrado");
        this.payments[index] = payment;
    }

    async findById(id: string): Promise<Payment> {
        const payment = this.payments.find(existentPayment => existentPayment.id === id);
        if (!payment) throw new NotFoundError("Pagamento não encontrado");
        return payment;
    }

    async findByExternalId(externalId: string): Promise<Payment> {
        const payment = this.payments.find(existentPayment => existentPayment.externalId === externalId);
        if (!payment) throw new NotFoundError("Pagamento não encontrado");
        return payment;
    }

    async listByUser(userId: string): Promise<Payment[]> {
        return this.payments
            .filter(payment => payment.userId === userId)
            .sort((first, second) => second.createdAt.getTime() - first.createdAt.getTime());
    }

    async saveEvent(eventId: string, event: string, payload: string): Promise<boolean> {
        const existent = this.events.get(eventId);
        if (existent) {
            if (existent.processedAt !== null) return false;
            existent.receivedAt = new Date();
            return true;
        }
        this.events.set(eventId, {
            event,
            payload,
            receivedAt: new Date(),
            processedAt: null
        });
        return true;
    }

    async markEventProcessed(eventId: string): Promise<void> {
        const paymentEvent = this.events.get(eventId);
        if (!paymentEvent) return;
        paymentEvent.processedAt = new Date();
    }

}
