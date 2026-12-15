import AvatarRepository from "../../domain/repository/AvatarRepository";
import FollowRepository from "../../domain/repository/FollowRepository";
import LinkRepository from "../../domain/repository/LinkRepository";
import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import UserRepository from "../../domain/repository/UserRepository";
import AvatarRepositoryMemory from "./memory/AvatarRepositoryMemory";
import FollowRepositoryMemory from "./memory/FollowRepositoryMemory";
import LinkRepositoryMemory from "./memory/LinkRepositoryMemory";
import UserRepositoryMemory from "./memory/UserRepositoryMemory";

export default class MemoryRepositoryFactory implements RepositoryFactory {
    
    readonly userRepository: UserRepository;
    readonly linkRepository: LinkRepository;
    readonly followRepository: FollowRepository;
    readonly avatarRepository: AvatarRepository;

    constructor() {
        this.userRepository = new UserRepositoryMemory();
        this.linkRepository = new LinkRepositoryMemory();
        this.followRepository = new FollowRepositoryMemory();
        this.avatarRepository = new AvatarRepositoryMemory();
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

}
