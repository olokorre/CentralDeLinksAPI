import crypto from "crypto";

import User from "../source/domain/entity/User";
import Payment from "../source/domain/entity/Payment";
import ValidationError from "../source/domain/error/ValidationError";
import NotFoundError from "../source/domain/error/NotFoundError";
import MemoryRepositoryFactory from "../source/infra/repository/MemoryRepositoryFactory";
import { PaymentGateway, TransparentCheckData, TransparentPixData } from "../source/infra/gateway/AbacatePayGateway";
import GetCatalog from "../source/useCase/getCatalog/GetCatalog";
import Checkout from "../source/useCase/checkout/Checkout";
import ProcessAbacateWebhook from "../source/useCase/processAbacateWebhook/ProcessAbacateWebhook";
import SetTheme from "../source/useCase/setTheme/SetTheme";
import RefundPurchase from "../source/useCase/refundPurchase/RefundPurchase";
import GetReceipt from "../source/useCase/getReceipt/GetReceipt";

process.env.ABACATEPAY_PUBLIC_KEY = "test-public-key";
process.env.ABACATEPAY_WEBHOOK_SECRET = "test-webhook-secret";

class FakeGateway implements PaymentGateway {

    checkStatus: string = "PAID";
    created: any[] = [];
    checked: string[] = [];

    async createTransparentPix(
        amountCents: number,
        description: string,
        externalId: string,
        metadata: Record<string, any>,
        expiresIn: number = 3600
    ): Promise<TransparentPixData> {
        this.created.push({ amountCents, description, externalId, metadata, expiresIn });
        return {
            id: "charge_" + externalId,
            status: "PENDING",
            brCode: "000201-pix",
            brCodeBase64: "cGl4",
            expiresAt: new Date(Date.now() + 3600000).toISOString()
        };
    }

    async checkTransparent(chargeId: string): Promise<TransparentCheckData> {
        this.checked.push(chargeId);
        return {
            id: chargeId,
            status: this.checkStatus,
            expiresAt: new Date(Date.now() + 3600000).toISOString()
        };
    }

}

let paymentCounter = 0;

function makePayment(params: {
    userId: string;
    featureKey?: string;
    amountCents?: number;
    status?: string;
    externalId?: string;
    providerChargeId?: string | null;
    paidAt?: Date | null;
}): Payment {
    const id = `payment_${++paymentCounter}`;
    const now = new Date();
    return new Payment(
        id,
        params.userId,
        params.featureKey ?? "theme:aurora",
        params.amountCents ?? 990,
        "PIX",
        "abacatepay",
        params.providerChargeId === undefined ? "charge_" + id : params.providerChargeId,
        params.externalId ?? "cdlink:" + id,
        params.status ?? "PENDING",
        null,
        null,
        null,
        params.paidAt ?? null,
        now,
        now
    );
}

function signedRequest(payload: any): { rawBody: Buffer; signature: string; webhookSecret: string } {
    const rawBody = Buffer.from(JSON.stringify(payload));
    const signature = crypto
        .createHmac("sha256", process.env.ABACATEPAY_PUBLIC_KEY as string)
        .update(rawBody)
        .digest("base64");
    return { rawBody, signature, webhookSecret: "test-webhook-secret" };
}

async function runWebhook(factory: MemoryRepositoryFactory, gateway: FakeGateway, payload: any) {
    const processAbacateWebhook = new ProcessAbacateWebhook(factory, gateway);
    return await processAbacateWebhook.execute(signedRequest(payload));
}

function completedPayload(eventId: string, externalId: string, amount: number, metadata?: Record<string, any>) {
    return {
        id: eventId,
        event: "transparent.completed",
        data: {
            transparent: {
                externalId,
                paidAmount: amount,
                metadata
            }
        }
    };
}

test("Deve listar o catalogo com os sete itens e os precos exatos", async function () {
    const factory = new MemoryRepositoryFactory();
    const getCatalog = new GetCatalog(factory);
    const items = await getCatalog.execute({});
    expect(items).toHaveLength(7);
    expect(items.map(item => item.priceCents)).toEqual([990, 990, 990, 1490, 990, 1990, 9990]);
    expect(items.every(item => item.owned === false)).toBe(true);
});

test("Deve marcar como owned o item que o viewer possui", async function () {
    const factory = new MemoryRepositoryFactory();
    const userRepository = factory.createUserRepository();
    const entitlementRepository = factory.createEntitlementRepository();
    const user = await userRepository.create(new User("viewer_catalogo", "password"));
    await entitlementRepository.grant(user.id, "brand:remove", null);
    const getCatalog = new GetCatalog(factory);
    const items = await getCatalog.execute({ viewerId: user.id });
    expect(items.find(item => item.featureKey === "brand:remove")?.owned).toBe(true);
    expect(items.find(item => item.featureKey === "qr:custom")?.owned).toBe(false);
});

test("Deve criar checkout do pacote fundador com externalId cdlink e chamar o gateway", async function () {
    const factory = new MemoryRepositoryFactory();
    const userRepository = factory.createUserRepository();
    const user = await userRepository.create(new User("comprador_pacote", "password"));
    const gateway = new FakeGateway();
    const checkout = new Checkout(factory, gateway);
    const output = await checkout.execute({ user, featureKey: "pack:founder" });
    const payment = await factory.createPaymentRepository().findById(output.paymentId);
    expect(payment.externalId.startsWith("cdlink:")).toBe(true);
    expect(payment.amountCents).toBe(9990);
    expect(gateway.created).toHaveLength(1);
    expect(gateway.created[0].amountCents).toBe(9990);
});

test("Nao deve permitir checkout de item ja possuido", async function () {
    const factory = new MemoryRepositoryFactory();
    const userRepository = factory.createUserRepository();
    const entitlementRepository = factory.createEntitlementRepository();
    const user = await userRepository.create(new User("dono_item", "password"));
    await entitlementRepository.grant(user.id, "brand:remove", null);
    const checkout = new Checkout(factory, new FakeGateway());
    await expect(checkout.execute({ user, featureKey: "brand:remove" }))
        .rejects.toThrow(new ValidationError("Você já tem este item"));
});

test("Nao deve processar evento repetido nem conceder de novo", async function () {
    const factory = new MemoryRepositoryFactory();
    const userRepository = factory.createUserRepository();
    const entitlementRepository = factory.createEntitlementRepository();
    const paymentRepository = factory.createPaymentRepository();
    const user = await userRepository.create(new User("webhook_repetido", "password"));
    const payment = makePayment({
        userId: user.id,
        featureKey: "pack:founder",
        amountCents: 9990,
        status: "PAID",
        externalId: "cdlink:evt_repetido",
        paidAt: new Date()
    });
    await paymentRepository.create(payment);
    const payload = completedPayload("evt_repetido", payment.externalId, 9990);

    const first = await runWebhook(factory, new FakeGateway(), payload);
    expect(first.processed).toBe(true);
    const afterFirst = await entitlementRepository.listActiveByUser(user.id);
    expect(afterFirst).toHaveLength(8);

    const second = await runWebhook(factory, new FakeGateway(), payload);
    expect(second).toEqual({ ignored: true });
    const afterSecond = await entitlementRepository.listActiveByUser(user.id);
    expect(afterSecond).toHaveLength(8);
});

test("Deve reprocessar o mesmo evento quando o primeiro processamento nao completou", async function () {
    const factory = new MemoryRepositoryFactory();
    const userRepository = factory.createUserRepository();
    const paymentRepository = factory.createPaymentRepository();
    const entitlementRepository = factory.createEntitlementRepository();
    const user = await userRepository.create(new User("webhook_retry_pendente", "password"));
    const payment = makePayment({
        userId: user.id,
        featureKey: "theme:aurora",
        amountCents: 990,
        status: "PENDING",
        externalId: "cdlink:evt_retry_pendente",
        providerChargeId: "charge_evt_retry_pendente"
    });
    await paymentRepository.create(payment);
    const payload = completedPayload("evt_retry_pendente", payment.externalId, 990);

    const gateway = new FakeGateway();
    gateway.checkStatus = "PENDING";
    const first = await runWebhook(factory, gateway, payload);
    expect(first).toEqual({ ignored: true });
    expect(await entitlementRepository.listActiveByUser(user.id)).toHaveLength(0);

    gateway.checkStatus = "PAID";
    const second = await runWebhook(factory, gateway, payload);
    expect(second).toEqual({ processed: true, paymentId: payment.id });
    const featureKeys = (await entitlementRepository.listActiveByUser(user.id)).map(entitlement => entitlement.featureKey);
    expect(featureKeys).toContain("theme:aurora");

    const third = await runWebhook(factory, gateway, payload);
    expect(third).toEqual({ ignored: true });
    const themeEntitlements = (await entitlementRepository.listActiveByUser(user.id))
        .filter(entitlement => entitlement.featureKey === "theme:aurora");
    expect(themeEntitlements).toHaveLength(1);
});

test("Nao deve processar evento de outra conta (externalId sem prefixo cdlink)", async function () {
    const factory = new MemoryRepositoryFactory();
    const userRepository = factory.createUserRepository();
    const paymentRepository = factory.createPaymentRepository();
    const entitlementRepository = factory.createEntitlementRepository();
    const user = await userRepository.create(new User("webhook_ponto", "password"));
    const payment = makePayment({
        userId: user.id,
        featureKey: "theme:aurora",
        status: "PAID",
        externalId: "ponto:evt_ponto",
        paidAt: new Date()
    });
    await paymentRepository.create(payment);

    const result = await runWebhook(
        factory,
        new FakeGateway(),
        completedPayload("evt_ponto", payment.externalId, 990)
    );
    expect(result).toEqual({ ignored: true });
    expect(await entitlementRepository.listActiveByUser(user.id)).toHaveLength(0);
});

test("Deve confirmar pagamento pendente e conceder entitlements do pacote", async function () {
    const factory = new MemoryRepositoryFactory();
    const userRepository = factory.createUserRepository();
    const paymentRepository = factory.createPaymentRepository();
    const entitlementRepository = factory.createEntitlementRepository();
    const user = await userRepository.create(new User("webhook_pago", "password"));
    const payment = makePayment({
        userId: user.id,
        featureKey: "pack:founder",
        amountCents: 9990,
        status: "PENDING",
        externalId: "cdlink:evt_pago",
        providerChargeId: "charge_evt_pago"
    });
    await paymentRepository.create(payment);
    const gateway = new FakeGateway();
    gateway.checkStatus = "PAID";

    const result = await runWebhook(
        factory,
        gateway,
        completedPayload("evt_pago", payment.externalId, 9990, { paymentId: payment.id })
    );

    expect(result).toEqual({ processed: true, paymentId: payment.id });
    expect(gateway.checked).toContain("charge_evt_pago");
    const updated = await paymentRepository.findById(payment.id);
    expect(updated.status).toBe("PAID");
    expect(updated.paidAt).not.toBeNull();
    const featureKeys = (await entitlementRepository.listActiveByUser(user.id)).map(entitlement => entitlement.featureKey);
    expect(featureKeys).toEqual(expect.arrayContaining([
        "pack:founder",
        "badge:founder",
        "brand:remove",
        "qr:custom",
        "badge:supporter",
        "theme:aurora",
        "theme:oceano",
        "theme:grafite"
    ]));
});

test("Deve completar entitlements faltantes quando o pagamento ja esta pago", async function () {
    const factory = new MemoryRepositoryFactory();
    const userRepository = factory.createUserRepository();
    const paymentRepository = factory.createPaymentRepository();
    const entitlementRepository = factory.createEntitlementRepository();
    const user = await userRepository.create(new User("webhook_retry", "password"));
    const payment = makePayment({
        userId: user.id,
        featureKey: "pack:founder",
        amountCents: 9990,
        status: "PAID",
        externalId: "cdlink:evt_retry",
        paidAt: new Date()
    });
    await paymentRepository.create(payment);
    await entitlementRepository.grant(user.id, "brand:remove", payment.id);

    const result = await runWebhook(
        factory,
        new FakeGateway(),
        completedPayload("evt_retry_reenvio", payment.externalId, 9990)
    );

    expect(result).toEqual({ processed: true, paymentId: payment.id });
    const entitlements = await entitlementRepository.listActiveByUser(user.id);
    const featureKeys = entitlements.map(entitlement => entitlement.featureKey);
    expect(featureKeys).toEqual(expect.arrayContaining([
        "badge:founder",
        "theme:aurora",
        "theme:oceano",
        "theme:grafite"
    ]));
    expect(featureKeys.filter(featureKey => featureKey === "brand:remove")).toHaveLength(1);
});

test("Nao deve permitir tema sem entitlement", async function () {
    const factory = new MemoryRepositoryFactory();
    const userRepository = factory.createUserRepository();
    const user = await userRepository.create(new User("sem_tema", "password"));
    const setTheme = new SetTheme(factory);
    await expect(setTheme.execute({ userId: user.id, themeKey: "aurora" }))
        .rejects.toThrow(new ValidationError("Você não possui este tema"));
});

test("Deve permitir tema para quem tem o pacote fundador", async function () {
    const factory = new MemoryRepositoryFactory();
    const userRepository = factory.createUserRepository();
    const entitlementRepository = factory.createEntitlementRepository();
    const user = await userRepository.create(new User("com_tema", "password"));
    await entitlementRepository.grant(user.id, "pack:founder", null);
    const setTheme = new SetTheme(factory);
    const output = await setTheme.execute({ userId: user.id, themeKey: "aurora" });
    expect(output.themeKey).toBe("aurora");
    const updated = await userRepository.findById(user.id);
    expect(updated.theme).toBe("aurora");
});

test("Deve reembolsar dentro da janela de sete dias e revogar o acesso", async function () {
    const factory = new MemoryRepositoryFactory();
    const userRepository = factory.createUserRepository();
    const paymentRepository = factory.createPaymentRepository();
    const entitlementRepository = factory.createEntitlementRepository();
    const user = await userRepository.create(new User("reembolso_ok", "password"));
    const payment = makePayment({
        userId: user.id,
        featureKey: "theme:aurora",
        status: "PAID",
        paidAt: new Date()
    });
    await paymentRepository.create(payment);
    await entitlementRepository.grant(user.id, "theme:aurora", payment.id);

    const refundPurchase = new RefundPurchase(factory);
    const output = await refundPurchase.execute({ userId: user.id, paymentId: payment.id });
    expect(output.status).toBe("REFUNDED");
    expect((await paymentRepository.findById(payment.id)).status).toBe("REFUNDED");
    expect(await entitlementRepository.hasActive(user.id, "theme:aurora")).toBe(false);
});

test("Nao deve reembolsar fora da janela de sete dias", async function () {
    const factory = new MemoryRepositoryFactory();
    const userRepository = factory.createUserRepository();
    const paymentRepository = factory.createPaymentRepository();
    const user = await userRepository.create(new User("reembolso_tarde", "password"));
    const payment = makePayment({
        userId: user.id,
        featureKey: "theme:aurora",
        status: "PAID",
        paidAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000)
    });
    await paymentRepository.create(payment);

    const refundPurchase = new RefundPurchase(factory);
    await expect(refundPurchase.execute({ userId: user.id, paymentId: payment.id }))
        .rejects.toThrow(new ValidationError("Prazo de reembolso de 7 dias expirado"));
});

test("Nao deve aceitar webhook com assinatura invalida", async function () {
    const factory = new MemoryRepositoryFactory();
    const processAbacateWebhook = new ProcessAbacateWebhook(factory, new FakeGateway());
    const rawBody = Buffer.from(JSON.stringify(completedPayload("evt_assinatura", "cdlink:x", 990)));
    await expect(processAbacateWebhook.execute({
        rawBody,
        signature: "assinatura-errada",
        webhookSecret: "test-webhook-secret"
    })).rejects.toThrow(new ValidationError("assinatura inválida"));
});

test("Deve gerar recibo em PDF para pagamento confirmado", async function () {
    const factory = new MemoryRepositoryFactory();
    const userRepository = factory.createUserRepository();
    const paymentRepository = factory.createPaymentRepository();
    const user = await userRepository.create(new User("recibo_pago", "password"));
    const payment = makePayment({
        userId: user.id,
        featureKey: "pack:founder",
        amountCents: 9990,
        status: "PAID",
        paidAt: new Date()
    });
    await paymentRepository.create(payment);

    const getReceipt = new GetReceipt(factory);
    const output = await getReceipt.execute({ userId: user.id, paymentId: payment.id });
    expect(output.mime).toBe("application/pdf");
    expect(Buffer.isBuffer(output.data)).toBe(true);
    expect(output.data.slice(0, 5).toString()).toBe("%PDF-");
    expect(output.filename).toBe(`recibo-${payment.id}.pdf`);
    expect(output.etag).toBe(`${payment.id}-${payment.updatedAt.getTime()}`);
});

test("Nao deve gerar recibo de pagamento pendente", async function () {
    const factory = new MemoryRepositoryFactory();
    const userRepository = factory.createUserRepository();
    const paymentRepository = factory.createPaymentRepository();
    const user = await userRepository.create(new User("recibo_pendente", "password"));
    const payment = makePayment({ userId: user.id, status: "PENDING" });
    await paymentRepository.create(payment);

    const getReceipt = new GetReceipt(factory);
    await expect(getReceipt.execute({ userId: user.id, paymentId: payment.id }))
        .rejects.toThrow(new ValidationError("Recibo disponível apenas para pagamentos confirmados"));
});

test("Nao deve gerar recibo de pagamento de outro usuario", async function () {
    const factory = new MemoryRepositoryFactory();
    const userRepository = factory.createUserRepository();
    const paymentRepository = factory.createPaymentRepository();
    const owner = await userRepository.create(new User("recibo_dono", "password"));
    const intruder = await userRepository.create(new User("recibo_intruso", "password"));
    const payment = makePayment({ userId: owner.id, status: "PAID", paidAt: new Date() });
    await paymentRepository.create(payment);

    const getReceipt = new GetReceipt(factory);
    await expect(getReceipt.execute({ userId: intruder.id, paymentId: payment.id }))
        .rejects.toThrow(new NotFoundError("Pagamento não encontrado"));
});

test("Deve gerar recibo de pagamento reembolsado", async function () {
    const factory = new MemoryRepositoryFactory();
    const userRepository = factory.createUserRepository();
    const paymentRepository = factory.createPaymentRepository();
    const user = await userRepository.create(new User("recibo_reembolsado", "password"));
    const payment = makePayment({
        userId: user.id,
        featureKey: "theme:aurora",
        status: "REFUNDED",
        paidAt: new Date()
    });
    await paymentRepository.create(payment);

    const getReceipt = new GetReceipt(factory);
    const output = await getReceipt.execute({ userId: user.id, paymentId: payment.id });
    expect(output.mime).toBe("application/pdf");
    expect(output.data.slice(0, 5).toString()).toBe("%PDF-");
    expect(output.data.length).toBeGreaterThan(1024);
});
