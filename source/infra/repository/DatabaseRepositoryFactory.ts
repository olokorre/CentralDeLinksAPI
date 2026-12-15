import AvatarRepository from "../../domain/repository/AvatarRepository";
import FollowRepository from "../../domain/repository/FollowRepository";
import LinkRepository from "../../domain/repository/LinkRepository";
import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import UserRepository from "../../domain/repository/UserRepository";
import Connection from "../database/Connection";
import AvatarRepositoryDatabase from "./database/AvatarRepositoryDatabase";
import FollowRepositoryDatabase from "./database/FollowRepositoryDatabase";
import LinkRepositoryDatabase from "./database/LinkRepositoryDatabase";
import UserRepositoryDatabase from "./database/UserRepositoryDatabase";

export default class DatabaseRepositoryFactory implements RepositoryFactory {

    readonly userRepository: UserRepository;
    readonly linkRepository: LinkRepository;
    readonly followRepository: FollowRepository;
    readonly avatarRepository: AvatarRepository;

    constructor(connection: Connection) {
        this.userRepository = new UserRepositoryDatabase(connection);
        this.linkRepository = new LinkRepositoryDatabase(connection);
        this.followRepository = new FollowRepositoryDatabase(connection);
        this.avatarRepository = new AvatarRepositoryDatabase(connection);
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
