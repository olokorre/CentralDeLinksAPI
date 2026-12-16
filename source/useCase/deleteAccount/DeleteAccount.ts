import { hash, compare } from "bcrypt";
import { randomUUID } from "crypto";

import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import UserRepository from "../../domain/repository/UserRepository";
import LinkRepository from "../../domain/repository/LinkRepository";
import AvatarRepository from "../../domain/repository/AvatarRepository";
import UnauthorizedError from "../../domain/error/UnauthorizedError";
import ValidationError from "../../domain/error/ValidationError";
import DeleteAccountInput from "./DeleteAccountInput";

export default class DeleteAccount {

    protected userRepository: UserRepository;
    protected linkRepository: LinkRepository;
    protected avatarRepository: AvatarRepository;

    constructor(repositoryFactory: RepositoryFactory) {
        this.userRepository = repositoryFactory.createUserRepository();
        this.linkRepository = repositoryFactory.createLinkRepository();
        this.avatarRepository = repositoryFactory.createAvatarRepository();
    }

    async execute(input: DeleteAccountInput): Promise<void> {
        if (!input.senha) throw new ValidationError("Password is required");
        if (input.user.excluidoEm) throw new UnauthorizedError("Invalid credentials");
        const isEqual = await compare(input.senha, input.user.password);
        if (!isEqual) throw new UnauthorizedError("Invalid credentials");
        const novoNick = "removido-" + input.user.id.replace(/-/g, "").slice(0, 10);
        const novoHash = await hash(randomUUID(), 10);
        const anonimizado = input.user.anonimizar(novoNick, novoHash, new Date());
        await this.userRepository.excluir(anonimizado);
        const links = await this.linkRepository.getAllByUser(input.user);
        for (const link of links) await this.linkRepository.delete(link);
        await this.avatarRepository.deleteByUserId(input.user.id);
    }

}
