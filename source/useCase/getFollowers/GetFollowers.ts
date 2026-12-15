import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import GetFollowersInput from "./GetFollowersInput";
import GetFollowersOutput from "./GetFollowersOutput";

export default class GetFollowers {
    private followRepository;
    private userRepository;

    constructor(repositoryFactory: RepositoryFactory) {
        this.followRepository = repositoryFactory.createFollowRepository();
        this.userRepository = repositoryFactory.createUserRepository();
    }

    async execute(input: GetFollowersInput): Promise<GetFollowersOutput[]> {
        const followerIds = await this.followRepository.getFollowerIds(input.user.id);
        const users = await Promise.all(followerIds.map(id => this.userRepository.findById(id)));
        return users.map(user => ({
            id: user.id,
            nick: user.nick,
            bio: user.bio
        }));
    }
}