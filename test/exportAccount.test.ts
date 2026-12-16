import Link from "../source/domain/entity/Link";
import User from "../source/domain/entity/User";
import MemoryRepositoryFactory from "../source/infra/repository/MemoryRepositoryFactory";
import ExportAccount from "../source/useCase/exportAccount/ExportAccount";

test("Deve exportar os dados da conta sem expor outros usuários", async function () {
    const factory = new MemoryRepositoryFactory();
    const userRepository = factory.createUserRepository();
    const linkRepository = factory.createLinkRepository();
    const followRepository = factory.createFollowRepository();

    const user = await userRepository.create(new User("olokorre", "password"));
    const other = await userRepository.create(new User("nemo", "password"));
    await linkRepository.save(new Link("https://www.youtube.com/", "Youtube", user.id, undefined, true));
    await followRepository.follow(user.id, other.id);
    await followRepository.follow(other.id, user.id);

    const exportAccount = new ExportAccount(factory);
    const output = await exportAccount.execute({ userId: user.id });

    expect(output.exportadoEm).toBeDefined();
    expect(output.conta).toEqual({
        nick: "olokorre",
        bio: "",
        criadoEm: user.createdAt.toISOString(),
        tema: "default"
    });
    expect(output.links).toHaveLength(1);
    expect(output.links[0]).toEqual({
        url: "https://www.youtube.com/",
        descricao: "Youtube",
        visibilidade: "public",
        criadoEm: output.links[0].criadoEm
    });
    expect(output.seguidores).toEqual({ seguindo: ["nemo"], seguidores: ["nemo"] });
    expect(output.compras).toEqual({ items: [], payments: [] });

    const json = JSON.stringify(output);
    expect(json).not.toContain(other.id);
    expect(json).not.toContain(other.password);
});
