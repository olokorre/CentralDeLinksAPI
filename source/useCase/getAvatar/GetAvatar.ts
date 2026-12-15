import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import AvatarRepository from "../../domain/repository/AvatarRepository";
import UserRepository from "../../domain/repository/UserRepository";
import GetAvatarOutput from "./GetAvatarOutput";

export default class GetAvatar {

    protected avatarRepository: AvatarRepository;
    protected userRepository: UserRepository;

    constructor(repositoryFactory: RepositoryFactory) {
        this.avatarRepository = repositoryFactory.createAvatarRepository();
        this.userRepository = repositoryFactory.createUserRepository();
    }

    async execute(input: { nick: string }): Promise<GetAvatarOutput> {
        const user = await this.userRepository.findByNick(input.nick);
        const avatar = await this.avatarRepository.findByUserId(user.id);
        return {
            mime: avatar.mime,
            data: avatar.data,
            avatarVersion: user.avatarVersion
        };
    }

}
