import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import GetFollowingInput from "./GetFollowingInput";
import GetFollowingOutput from "./GetFollowingOutput";

export default class GetFollowing {
    private followRepository;
    private userRepository;

    constructor(repositoryFactory: RepositoryFactory) {
        this.followRepository = repositoryFactory.createFollowRepository();
        this.userRepository = repositoryFactory.createUserRepository();
    }

    async execute(input: GetFollowingInput): Promise<GetFollowingOutput[]> {
        const followingIds = await this.followRepository.getFollowingIds(input.user.id);
        const users = await Promise.all(followingIds.map(id => this.userRepository.findById(id)));
        return users.map(user => ({
            id: user.id,
            nick: user.nick,
            bio: user.bio
        }));
    }
}