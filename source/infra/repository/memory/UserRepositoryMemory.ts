import User from "../../../domain/entity/User";
import UserRepository from "../../../domain/repository/UserRepository";
import NotFoundError from "../../../domain/error/NotFoundError";
import ValidationError from "../../../domain/error/ValidationError";

export default class UserRepositoryMemory implements UserRepository {

    private users: User[];

    constructor() {
        this.users = [];
    }

    async findByNick(nick: string): Promise<User> {
        const user = this.users.find(user => user.nick === nick);
        if (!user) throw new NotFoundError("User not found");
        return user;
    }

    async create(user: User): Promise<User> {
        const exists = this.users.find(existentUser => existentUser.nick === user.nick);
        if (exists) throw new ValidationError("Nick already exists");
        this.users.push(user);
        return user;
    }

    async getAll(): Promise<User[]> {
        return this.users.filter(user => !user.excluidoEm);
    }

    async findById(userId: string): Promise<User> {
        const user = this.users.find(user => user.id === userId);
        if (!user) throw new NotFoundError("User not found");
        return user;
    }

    async clear(): Promise<void> {
        const totalUsers = this.users.length;
        for (let i = 0; i < totalUsers; i++)
            this.users.pop();
    }

    async chageUserPassword(user: User, newPassword: string): Promise<void> {
        for (const index in this.users) {
            if (this.users[index].id !== user.id) continue;
            this.users[index] = new User(user.nick, newPassword, user.id, user.bio, user.avatarVersion, user.createdAt, user.theme, user.excluidoEm);
        }
    }

    async search(nick: string, page?: number, limit?: number): Promise<User[]> {
        const users = this.users.filter(user => !user.excluidoEm && user.nick.includes(nick));
        if (page === undefined || limit === undefined) return users;
        return users.slice((page - 1) * limit, page * limit);
    }

    async updateBio(user: User, newBio: string): Promise<void> {
        for (const index in this.users) {
            if (this.users[index].id !== user.id) continue;
            this.users[index] = new User(user.nick, user.password, user.id, newBio, user.avatarVersion, user.createdAt, user.theme, user.excluidoEm);
        }
    }

    async updateAvatarVersion(user: User, version: number): Promise<void> {
        for (const index in this.users) {
            if (this.users[index].id !== user.id) continue;
            this.users[index] = new User(user.nick, user.password, user.id, user.bio, version, user.createdAt, user.theme, user.excluidoEm);
        }
    }

    async updateTheme(user: User, theme: string): Promise<void> {
        for (const index in this.users) {
            if (this.users[index].id !== user.id) continue;
            this.users[index] = new User(user.nick, user.password, user.id, user.bio, user.avatarVersion, user.createdAt, theme, user.excluidoEm);
        }
    }

    async delete(user: User): Promise<void> {
        const index = this.users.findIndex(u => u.id === user.id);
        if (index >= 0) this.users.splice(index, 1);
    }

    async excluir(user: User): Promise<void> {
        const index = this.users.findIndex(u => u.id === user.id);
        if (index >= 0) this.users[index] = new User(user.nick, user.password, user.id, "", user.avatarVersion, user.createdAt, user.theme, user.excluidoEm);
    }

}
