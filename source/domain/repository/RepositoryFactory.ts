import AvatarRepository from "./AvatarRepository";
import EntitlementRepository from "./EntitlementRepository";
import FollowRepository from "./FollowRepository";
import LinkRepository from "./LinkRepository";
import PaymentRepository from "./PaymentRepository";
import UserRepository from "./UserRepository";

export default interface RepositoryFactory {

    createUserRepository(): UserRepository;
    createLinkRepository(): LinkRepository;
    createFollowRepository(): FollowRepository;
    createAvatarRepository(): AvatarRepository;
    createEntitlementRepository(): EntitlementRepository;
    createPaymentRepository(): PaymentRepository;

}
