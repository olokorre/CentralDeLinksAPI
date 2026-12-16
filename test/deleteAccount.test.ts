import Avatar from "../source/domain/entity/Avatar";
import Link from "../source/domain/entity/Link";
import Payment from "../source/domain/entity/Payment";
import RepositoryFactory from "../source/domain/repository/RepositoryFactory";
import UnauthorizedError from "../source/domain/error/UnauthorizedError";
import ValidationError from "../source/domain/error/ValidationError";
import NotFoundError from "../source/domain/error/NotFoundError";
import MemoryRepositoryFactory from "../source/infra/repository/MemoryRepositoryFactory";
import CreateUser from "../source/useCase/createUser/CreateUser";
import DeleteAccount from "../source/useCase/deleteAccount/DeleteAccount";

let repositoryFactory: RepositoryFactory;

beforeEach(function () {
    repositoryFactory = new MemoryRepositoryFactory();
});

async function createUser(nick: string) {
    const createUser = new CreateUser(repositoryFactory);
    await createUser.execute({ nick, password: "password" });
    return await repositoryFactory.createUserRepository().findByNick(nick);
}

test("Não deve excluir a conta com senha errada e não deve alterar o usuário", async function () {
    const user = await createUser("olokorre");
    const deleteAccount = new DeleteAccount(repositoryFactory);
    await expect(deleteAccount.execute({ user, senha: "senha_errada" }))
        .rejects.toThrow(new UnauthorizedError("Invalid credentials"));
    const stored = await repositoryFactory.createUserRepository().findById(user.id);
    expect(stored.nick).toBe("olokorre");
    expect(stored.password).toBe(user.password);
    expect(stored.bio).toBe("");
    expect(stored.excluidoEm).toBeNull();
});

test("Deve anonimizar a conta, apagar links e avatar e manter pagamentos", async function () {
    const user = await createUser("olokorre");
    const linkRepository = repositoryFactory.createLinkRepository();
    const avatarRepository = repositoryFactory.createAvatarRepository();
    const paymentRepository = repositoryFactory.createPaymentRepository();
    const entitlementRepository = repositoryFactory.createEntitlementRepository();

    await linkRepository.save(new Link("https://www.youtube.com/", "Youtube", user.id));
    await avatarRepository.save(new Avatar(user.id, "image/png", 10, Buffer.from("avatar")));
    const now = new Date();
    await paymentRepository.create(new Payment("payment_1", user.id, "theme:aurora", 990, "PIX", "abacatepay", "charge_1", "cdlink:evt_1", "PAID", null, null, null, now, now, now));
    await entitlementRepository.grant(user.id, "theme:aurora", "payment_1");

    const oldPassword = user.password;
    const deleteAccount = new DeleteAccount(repositoryFactory);
    await deleteAccount.execute({ user, senha: "password" });

    const stored = await repositoryFactory.createUserRepository().findById(user.id);
    expect(stored.nick.startsWith("removido-")).toBe(true);
    expect(stored.bio).toBe("");
    expect(stored.excluidoEm).not.toBeNull();
    expect(stored.password).not.toBe(oldPassword);

    expect(await linkRepository.getAllByUser(user)).toHaveLength(0);
    await expect(avatarRepository.findByUserId(user.id))
        .rejects.toThrow(new NotFoundError("Avatar not found"));
    expect(await paymentRepository.listByUser(user.id)).toHaveLength(1);
    expect(await entitlementRepository.listActiveByUser(user.id)).toHaveLength(1);
});

test("Não deve excluir uma conta que já foi excluída", async function () {
    const user = await createUser("olokorre");
    const deleteAccount = new DeleteAccount(repositoryFactory);
    await deleteAccount.execute({ user, senha: "password" });
    const stored = await repositoryFactory.createUserRepository().findById(user.id);
    await expect(deleteAccount.execute({ user: stored, senha: "password" }))
        .rejects.toThrow(new UnauthorizedError("Invalid credentials"));
});

test("Nao deve excluir a conta sem informar a senha", async function () {
    const user = await createUser("olokorre");
    const deleteAccount = new DeleteAccount(repositoryFactory);
    await expect(deleteAccount.execute({ user, senha: "" }))
        .rejects.toThrow(new ValidationError("Password is required"));
    const stored = await repositoryFactory.createUserRepository().findById(user.id);
    expect(stored.nick).toBe("olokorre");
    expect(stored.excluidoEm).toBeNull();
});
