import RepositoryFactory from "../source/domain/repository/RepositoryFactory";
import MemoryRepositoryFactory from "../source/infra/repository/MemoryRepositoryFactory";
import AddLink from "../source/useCase/addLink/AddLink";
import CreateUser from "../source/useCase/createUser/CreateUser";
import ValidationError from "../source/domain/error/ValidationError";

const createUser = async function () {
    const createUser = new CreateUser(repositoryFactory);
    await createUser.execute({
        nick: "olokorre",
        password: "password"
    });
}

let repositoryFactory: RepositoryFactory;

beforeEach(function () {
    repositoryFactory = new MemoryRepositoryFactory();
});

test("Deve um usuário deve logado deve adicionar um link", async function () {
    await createUser();
    const user = await repositoryFactory
        .createUserRepository()
        .findByNick('olokorre');
    const input = {
        user,
        url: 'https://music.youtube.com/',
        description: 'Youtube Music'
    }
    const addLink = new AddLink(repositoryFactory);
    const output = await addLink.execute(input);
    expect(output.url).toBe('https://music.youtube.com/');
});

test("Deve adicionar um link público com isPublic true", async function () {
    await createUser();
    const user = await repositoryFactory
        .createUserRepository()
        .findByNick('olokorre');
    const input = {
        user,
        url: 'https://music.youtube.com/',
        description: 'Youtube Music',
        isPublic: true
    }
    const addLink = new AddLink(repositoryFactory);
    const output = await addLink.execute(input);
    expect(output.url).toBe('https://music.youtube.com/');
    const savedLink = await repositoryFactory
        .createLinkRepository()
        .findById(output.id);
    expect(savedLink.isPublic).toBe(true);
});

test("Deve adicionar um link privado por padrão sem isPublic", async function () {
    await createUser();
    const user = await repositoryFactory
        .createUserRepository()
        .findByNick('olokorre');
    const input = {
        user,
        url: 'https://music.youtube.com/',
        description: 'Youtube Music'
    }
    const addLink = new AddLink(repositoryFactory);
    const output = await addLink.execute(input);
    expect(output.url).toBe('https://music.youtube.com/');
    const savedLink = await repositoryFactory
        .createLinkRepository()
        .findById(output.id);
    expect(savedLink.isPublic).toBe(false);
});

test("Não deve adicionar um link com descrição maior que 255 caracteres", async function () {
    await createUser();
    const user = await repositoryFactory
        .createUserRepository()
        .findByNick('olokorre');
    const addLink = new AddLink(repositoryFactory);
    const input = {
        user,
        url: 'https://music.youtube.com/',
        description: 'a'.repeat(256)
    }
    await expect(addLink.execute(input)).rejects.toThrow(new ValidationError("Description too long"));
});

test("Não deve adicionar um link com descrição vazia", async function () {
    await createUser();
    const user = await repositoryFactory
        .createUserRepository()
        .findByNick('olokorre');
    const addLink = new AddLink(repositoryFactory);
    const input = {
        user,
        url: 'https://music.youtube.com/',
        description: ''
    }
    await expect(addLink.execute(input)).rejects.toThrow(new ValidationError("Description cannot be empty"));
});

test("Não deve adicionar um link com descrição só de espaços", async function () {
    await createUser();
    const user = await repositoryFactory
        .createUserRepository()
        .findByNick('olokorre');
    const addLink = new AddLink(repositoryFactory);
    const input = {
        user,
        url: 'https://music.youtube.com/',
        description: '   '
    }
    await expect(addLink.execute(input)).rejects.toThrow(new ValidationError("Description cannot be empty"));
});
