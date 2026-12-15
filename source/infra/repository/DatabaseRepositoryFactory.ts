import AvatarRepository from "../../domain/repository/AvatarRepository";
import EntitlementRepository from "../../domain/repository/EntitlementRepository";
import FollowRepository from "../../domain/repository/FollowRepository";
import LinkRepository from "../../domain/repository/LinkRepository";
import PaymentRepository from "../../domain/repository/PaymentRepository";
import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import UserRepository from "../../domain/repository/UserRepository";
import Connection from "../database/Connection";
import AvatarRepositoryDatabase from "./database/AvatarRepositoryDatabase";
import EntitlementRepositoryDatabase from "./database/EntitlementRepositoryDatabase";
import FollowRepositoryDatabase from "./database/FollowRepositoryDatabase";
import LinkRepositoryDatabase from "./database/LinkRepositoryDatabase";
import PaymentRepositoryDatabase from "./database/PaymentRepositoryDatabase";
import UserRepositoryDatabase from "./database/UserRepositoryDatabase";

export default class DatabaseRepositoryFactory implements RepositoryFactory {

    readonly userRepository: UserRepository;
    readonly linkRepository: LinkRepository;
    readonly followRepository: FollowRepository;
    readonly avatarRepository: AvatarRepository;
    readonly entitlementRepository: EntitlementRepository;
    readonly paymentRepository: PaymentRepository;

    constructor(connection: Connection) {
        this.userRepository = new UserRepositoryDatabase(connection);
        this.linkRepository = new LinkRepositoryDatabase(connection);
        this.followRepository = new FollowRepositoryDatabase(connection);
        this.avatarRepository = new AvatarRepositoryDatabase(connection);
        this.entitlementRepository = new EntitlementRepositoryDatabase(connection);
        this.paymentRepository = new PaymentRepositoryDatabase(connection);
    }

    createUserRepository(): UserRepository {
        return this.userRepository;
    }
    
    createLinkRepository(): LinkRepository {
        return this.linkRepository;
    }

    createFollowRepository(): FollowRepository {
        return this.followRepository;
    }

    createAvatarRepository(): AvatarRepository {
        return this.avatarRepository;
    }

    createEntitlementRepository(): EntitlementRepository {
        return this.entitlementRepository;
    }

    createPaymentRepository(): PaymentRepository {
        return this.paymentRepository;
    }

}
