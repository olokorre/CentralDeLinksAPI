import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import DeleteAccountInput from "./DeleteAccountInput";

export default class DeleteAccount {
    private userRepository;

    constructor(repositoryFactory: RepositoryFactory) {
        this.userRepository = repositoryFactory.createUserRepository();
    }

    async execute(input: DeleteAccountInput): Promise<void> {
        await this.userRepository.delete(input.user);
    }
}