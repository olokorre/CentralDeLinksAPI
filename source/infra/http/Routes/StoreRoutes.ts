import RepositoryFactory from "../../../domain/repository/RepositoryFactory";
import StoreController from "../../controller/StoreController";
import Http from "../Http";
import AuthExpress from "../middleware/AuthExpress";
import ModelRoutes from "./ModelRoutes";

export default class StoreRoutes implements ModelRoutes {

    protected storeController: StoreController;

    constructor(readonly http: Http, repositoryFactory: RepositoryFactory) {
        this.storeController = new StoreController(repositoryFactory, new AuthExpress(repositoryFactory));
    }

    init(): void {
        this.http.route("get", "/store/catalog", false, async (params: any, body: any, headers: any) => {
            return await this.storeController.getCatalog(headers);
        });

        this.http.route("post", "/store/checkout", true, async (params: any, body: any) => {
            return await this.storeController.checkout(body);
        });

        this.http.route("get", "/store/purchases", true, async (params: any, body: any) => {
            return await this.storeController.listPurchases(body);
        });

        this.http.route("get", "/store/purchases/:id/receipt", true, async (params: any, body: any) => {
            return await this.storeController.getReceipt(params, body);
        }, true);

        this.http.route("get", "/store/purchases/:id", true, async (params: any, body: any) => {
            return await this.storeController.getPurchase(params, body);
        });

        this.http.route("patch", "/store/theme", true, async (params: any, body: any) => {
            return await this.storeController.setTheme(body);
        });

        this.http.route("post", "/store/purchases/:id/refund", true, async (params: any, body: any) => {
            return await this.storeController.refund(params, body);
        });

        this.http.route("post", "/store/webhook", false, async (params: any, body: any, headers: any, request: any) => {
            return await this.storeController.processWebhook(params, body, headers, request);
        });
    }

}
