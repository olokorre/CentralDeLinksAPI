import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import UserRepository from "../../domain/repository/UserRepository";
import ListPurchases from "../listPurchases/ListPurchases";
import ExportAccountInput from "./ExportAccountInput";
import ExportAccountOutput from "./ExportAccountOutput";

export default class ExportAccount {

    constructor(readonly repositoryFactory: RepositoryFactory) {
    }

    async execute(input: ExportAccountInput): Promise<ExportAccountOutput> {
        const userRepository = this.repositoryFactory.createUserRepository();
        const linkRepository = this.repositoryFactory.createLinkRepository();
        const followRepository = this.repositoryFactory.createFollowRepository();
        const user = await userRepository.findById(input.userId);
        const [links, followingIds, followerIds] = await Promise.all([
            linkRepository.getAllByUser(user),
            followRepository.getFollowingIds(user.id),
            followRepository.getFollowerIds(user.id)
        ]);
        const [seguindo, seguidores] = await Promise.all([
            this.nicksFor(userRepository, followingIds),
            this.nicksFor(userRepository, followerIds)
        ]);
        const listPurchases = new ListPurchases(this.repositoryFactory);
        const compras = await listPurchases.execute({ userId: user.id });
        return {
            exportadoEm: new Date().toISOString(),
            conta: {
                nick: user.nick,
                bio: user.bio,
                criadoEm: user.createdAt.toISOString(),
                tema: user.theme
            },
            links: links.map(link => ({
                url: link.url,
                descricao: link.description,
                visibilidade: link.isPublic ? "public" : "private",
                criadoEm: link.createdAt.toISOString()
            })),
            seguidores: {
                seguindo,
                seguidores
            },
            compras
        };
    }

    private async nicksFor(userRepository: UserRepository, userIds: string[]): Promise<string[]> {
        const nicks = await Promise.all(userIds.map(async userId => {
            try {
                const user = await userRepository.findById(userId);
                return user.nick;
            } catch {
                return null;
            }
        }));
        return nicks.filter((nick): nick is string => nick !== null);
    }

}
