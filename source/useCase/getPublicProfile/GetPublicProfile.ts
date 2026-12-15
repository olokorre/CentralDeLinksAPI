import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import GetPublicProfileInput from "./GetPublicProfileInput";
import GetPublicProfileOutput from "./GetPublicProfileOutput";

export default class GetPublicProfile {

    constructor(readonly repositoryFactory: RepositoryFactory) {
    }

    async execute(input: GetPublicProfileInput): Promise<GetPublicProfileOutput> {
        const userRepository = this.repositoryFactory.createUserRepository();
        const linkRepository = this.repositoryFactory.createLinkRepository();
        const followRepository = this.repositoryFactory.createFollowRepository();
        const entitlementRepository = this.repositoryFactory.createEntitlementRepository();
        const user = await userRepository.findByNick(input.nick);
        const links = await linkRepository.getPublicLinksByUser(user);
        const [followers, following, entitlements] = await Promise.all([
            followRepository.countFollowers(user.id),
            followRepository.countFollowing(user.id),
            entitlementRepository.listActiveByUser(user.id)
        ]);
        const featureKeys = new Set(entitlements.map(entitlement => entitlement.featureKey));
        const isFounder = featureKeys.has("pack:founder");
        const brandRemoved = isFounder || featureKeys.has("brand:remove");
        const badge = isFounder || featureKeys.has("badge:founder")
            ? "founder"
            : featureKeys.has("badge:supporter")
                ? "supporter"
                : null;
        const qrCustom = isFounder || featureKeys.has("qr:custom");
        const isFollowing = input.viewerId ? await followRepository.isFollowing(input.viewerId, user.id) : undefined;
        return {
            nick: user.nick,
            bio: user.bio,
            createdAt: user.createdAt.toISOString(),
            links: links.map(link => ({
                id: link.id,
                description: link.description,
                url: link.url,
                createdAt: link.createdAt.toISOString()
            })),
            followers,
            following,
            ...(isFollowing !== undefined ? { isFollowing } : {}),
            theme: user.theme,
            brandRemoved,
            badge,
            qrCustom
        };
    }

}
