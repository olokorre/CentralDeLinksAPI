import Link from "../source/domain/entity/Link";
import User from "../source/domain/entity/User";
import ValidationError from "../source/domain/error/ValidationError";

test("Deve criar um link simples que pertence a um usuário", function () {
    const user = new User('olokorre', 'password');
    const link = new Link('https://server-foda.com:8006/', 'My proxmox', user.id);
    expect(link.url).toBe('https://server-foda.com:8006/');
    expect(link.userId).toBe(user.id);
});

test("Não deve permitir a criação de um link com URL inválida", function () {
    const user = new User('olokorre', 'password');
    expect(() => new Link('test', 'My proxmox', user.id)).toThrow(new ValidationError('Invalid URL'));
});

test("Não deve permitir a criação de um link com esquema diferente de http e https", function () {
    const user = new User('olokorre', 'password');
    expect(() => new Link('ftp://server-foda.com:8006/', 'My proxmox', user.id))
        .toThrow(new ValidationError('URL must be http or https'));
    expect(() => new Link('file:///etc/passwd', 'My proxmox', user.id))
        .toThrow(new ValidationError('URL must be http or https'));
});

test("Não deve permitir criar um link com usuário inválido", function () {
    expect(() => new Link('https://server-foda.com:8006/', 'My proxmox', 'userId')).toThrow(new Error("Invalid UserID"));
});

test("Não deve permitir criar um link com descrição vazia", function () {
    const user = new User('olokorre', 'password');
    expect(() => new Link('https://server-foda.com:8006/', '', user.id))
        .toThrow(new ValidationError('Description cannot be empty'));
});

test("Não deve permitir criar um link com descrição só de espaços", function () {
    const user = new User('olokorre', 'password');
    expect(() => new Link('https://server-foda.com:8006/', '   ', user.id))
        .toThrow(new ValidationError('Description cannot be empty'));
});

test("Deve permitir criar um link com descrição de 255 caracteres", function () {
    const user = new User('olokorre', 'password');
    const link = new Link('https://server-foda.com:8006/', 'a'.repeat(255), user.id);
    expect(link.description).toBe('a'.repeat(255));
});

test("Não deve permitir criar um link com descrição de 256 caracteres", function () {
    const user = new User('olokorre', 'password');
    expect(() => new Link('https://server-foda.com:8006/', 'a'.repeat(256), user.id))
        .toThrow(new ValidationError('Description too long'));
});

test("Não deve permitir mudar a descrição de um link para vazia", function () {
    const user = new User('olokorre', 'password');
    const link = new Link('https://server-foda.com:8006/', 'My proxmox', user.id);
    expect(() => link.changeDescription('   '))
        .toThrow(new ValidationError('Description cannot be empty'));
});

test("Deve mudar a descrição de um link", function () {
    const user = new User('olokorre', 'password');
    const link = new Link('https://server-foda.com:8006/', 'My proxmox', user.id);
    link.changeDescription('Meu servidor');
    expect(link.description).toBe('Meu servidor');
});

