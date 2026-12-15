import AvatarRepository from "../../domain/repository/AvatarRepository";
import EntitlementRepository from "../../domain/repository/EntitlementRepository";
import FollowRepository from "../../domain/repository/FollowRepository";
import LinkRepository from "../../domain/repository/LinkRepository";
import PaymentRepository from "../../domain/repository/PaymentRepository";
import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import UserRepository from "../../domain/repository/UserRepository";
import AvatarRepositoryMemory from "./memory/AvatarRepositoryMemory";
import EntitlementRepositoryMemory from "./memory/EntitlementRepositoryMemory";
import FollowRepositoryMemory from "./memory/FollowRepositoryMemory";
import LinkRepositoryMemory from "./memory/LinkRepositoryMemory";
import PaymentRepositoryMemory from "./memory/PaymentRepositoryMemory";
import UserRepositoryMemory from "./memory/UserRepositoryMemory";

export default class MemoryRepositoryFactory implements RepositoryFactory {
    
    readonly userRepository: UserRepository;
    readonly linkRepository: LinkRepository;
    readonly followRepository: FollowRepository;
    readonly avatarRepository: AvatarRepository;
    readonly entitlementRepository: EntitlementRepository;
    readonly paymentRepository: PaymentRepository;

    constructor() {
        this.userRepository = new UserRepositoryMemory();
        this.linkRepository = new LinkRepositoryMemory();
        this.followRepository = new FollowRepositoryMemory();
        this.avatarRepository = new AvatarRepositoryMemory();
        this.entitlementRepository = new EntitlementRepositoryMemory();
        this.paymentRepository = new PaymentRepositoryMemory();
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
