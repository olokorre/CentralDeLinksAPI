import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import Checkout from "../../useCase/checkout/Checkout";
import CheckoutOutput from "../../useCase/checkout/CheckoutOutput";
import GetCatalog from "../../useCase/getCatalog/GetCatalog";
import StoreItemOutput from "../../useCase/getCatalog/GetCatalogOutput";
import GetPurchase from "../../useCase/getPurchase/GetPurchase";
import GetPurchaseOutput from "../../useCase/getPurchase/GetPurchaseOutput";
import GetReceipt from "../../useCase/getReceipt/GetReceipt";
import GetReceiptOutput from "../../useCase/getReceipt/GetReceiptOutput";
import ListPurchases from "../../useCase/listPurchases/ListPurchases";
import ListPurchasesOutput from "../../useCase/listPurchases/ListPurchasesOutput";
import ProcessAbacateWebhook from "../../useCase/processAbacateWebhook/ProcessAbacateWebhook";
import ProcessAbacateWebhookOutput from "../../useCase/processAbacateWebhook/ProcessAbacateWebhookOutput";
import RefundPurchase from "../../useCase/refundPurchase/RefundPurchase";
import RefundPurchaseOutput from "../../useCase/refundPurchase/RefundPurchaseOutput";
import SetTheme from "../../useCase/setTheme/SetTheme";
import SetThemeOutput from "../../useCase/setTheme/SetThemeOutput";
import Auth from "../http/middleware/Auth";

export default class StoreController {

    constructor(protected repositoryFactory: RepositoryFactory, protected auth: Auth) {
    }

    async getCatalog(headers: any = {}): Promise<StoreItemOutput[]> {
        const token = headers?.["access-token"];
        let viewerId: string | undefined;
        if (token) {
            const viewer = await this.auth.authenticate(token);
            viewerId = viewer?.id;
        }
        const getCatalog = new GetCatalog(this.repositoryFactory);
        return await getCatalog.execute({ viewerId });
    }

    async checkout(body: any): Promise<CheckoutOutput> {
        const checkout = new Checkout(this.repositoryFactory);
        return await checkout.execute({ user: body.user, featureKey: body.featureKey });
    }

    async listPurchases(body: any): Promise<ListPurchasesOutput> {
        const listPurchases = new ListPurchases(this.repositoryFactory);
        return await listPurchases.execute({ userId: body.user.id });
    }

    async getPurchase(params: any, body: any): Promise<GetPurchaseOutput> {
        const getPurchase = new GetPurchase(this.repositoryFactory);
        return await getPurchase.execute({ userId: body.user.id, paymentId: params.id });
    }

    async getReceipt(params: any, body: any): Promise<GetReceiptOutput> {
        const getReceipt = new GetReceipt(this.repositoryFactory);
        return await getReceipt.execute({ userId: body.user.id, paymentId: params.id });
    }

    async setTheme(body: any): Promise<SetThemeOutput> {
        const setTheme = new SetTheme(this.repositoryFactory);
        return await setTheme.execute({ userId: body.user.id, themeKey: body.themeKey });
    }

    async refund(params: any, body: any): Promise<RefundPurchaseOutput> {
        const refundPurchase = new RefundPurchase(this.repositoryFactory);
        return await refundPurchase.execute({ userId: body.user.id, paymentId: params.id });
    }

    async processWebhook(params: any, body: any, headers: any, request: any): Promise<ProcessAbacateWebhookOutput> {
        const processAbacateWebhook = new ProcessAbacateWebhook(this.repositoryFactory);
        const signature = headers?.["x-webhook-signature"] ?? headers?.["X-Webhook-Signature"];
        return await processAbacateWebhook.execute({
            rawBody: request?.rawBody ?? Buffer.from(""),
            signature,
            webhookSecret: body?.webhookSecret
        });
    }

}
