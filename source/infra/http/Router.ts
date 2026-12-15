import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import Http from "./Http";
import FeedRoutes from "./Routes/FeedRoutes";
import LinkRoutes from "./Routes/LinkRoutes";
import ProfileRoutes from "./Routes/ProfileRoutes";
import StoreRoutes from "./Routes/StoreRoutes";
import UserRoutes from "./Routes/UserRoutes";
export default class Router {

	protected userRoutes: UserRoutes;
	protected linkRoutes: LinkRoutes;
	protected profileRoutes: ProfileRoutes;
	protected feedRoutes: FeedRoutes;
	protected storeRoutes: StoreRoutes;

	constructor(readonly http: Http, readonly repositoryFactory: RepositoryFactory) {
		this.userRoutes = new UserRoutes(this.http, this.repositoryFactory);
		this.linkRoutes = new LinkRoutes(this.http, this.repositoryFactory);
		this.profileRoutes = new ProfileRoutes(this.http, this.repositoryFactory);
		this.feedRoutes = new FeedRoutes(this.http, this.repositoryFactory);
		this.storeRoutes = new StoreRoutes(this.http, this.repositoryFactory);
	}

	init() {
		this.http.route("get", "/", true, async (params: any, body: any) => {
			return {
				message: "welcome"
			}
		});
		this.userRoutes.init();
		this.linkRoutes.init();
		this.profileRoutes.init();
		this.feedRoutes.init();
		this.storeRoutes.init();
	}
}
