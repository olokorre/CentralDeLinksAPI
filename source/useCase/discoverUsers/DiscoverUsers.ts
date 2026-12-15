import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import parsePagination from "../../domain/validation/parsePagination";
import DiscoverUsersInput from "./DiscoverUsersInput";
import DiscoverUsersOutput from "./DiscoverUsersOutput";

interface Candidate {

    nick: string;
    bio: string;
    avatarVersion: number;
    publicLinksCount: number;
    hasBio: boolean;
    createdAt: Date;

}

export default class DiscoverUsers {

    constructor(readonly repositoryFactory: RepositoryFactory) {
    }

    async execute(input: DiscoverUsersInput): Promise<DiscoverUsersOutput[]> {
        const { page, limit } = parsePagination(input.page, input.limit);
        const userRepository = this.repositoryFactory.createUserRepository();
        const linkRepository = this.repositoryFactory.createLinkRepository();
        const [users, links] = await Promise.all([
            userRepository.getAll(),
            linkRepository.getAll()
        ]);
        const publicLinksCount = new Map<string, number>();
        for (const link of links) {
            if (!link.isPublic) continue;
            publicLinksCount.set(link.userId, (publicLinksCount.get(link.userId) ?? 0) + 1);
        }
        const candidates: Candidate[] = [];
        for (const user of users) {
            if (input.viewerId && user.id === input.viewerId) continue;
            const count = publicLinksCount.get(user.id) ?? 0;
            const hasBio = user.bio.trim().length > 0;
            if (count === 0 && !hasBio) continue;
            candidates.push({
                nick: user.nick,
                bio: user.bio,
                avatarVersion: user.avatarVersion,
                publicLinksCount: count,
                hasBio,
                createdAt: user.createdAt
            });
        }
        candidates.sort((first, second) => {
            if (second.publicLinksCount !== first.publicLinksCount) return second.publicLinksCount - first.publicLinksCount;
            if (second.hasBio !== first.hasBio) return second.hasBio ? 1 : -1;
            return second.createdAt.getTime() - first.createdAt.getTime();
        });
        return candidates.slice((page - 1) * limit, page * limit).map(candidate => ({
            nick: candidate.nick,
            bio: candidate.bio,
            avatarVersion: candidate.avatarVersion,
            publicLinksCount: candidate.publicLinksCount
        }));
    }

}
