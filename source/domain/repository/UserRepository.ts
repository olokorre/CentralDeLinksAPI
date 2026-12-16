import User from "../entity/User";

export default interface UserRepository {

    create(user: User): Promise<User>;
    findByNick(nick: string): Promise<User>;
    getAll(): Promise<User[]>;
    findById(userId: string): Promise<User>;
    clear(): Promise<void>;
    chageUserPassword(user: User, newPassword: string): Promise<void>;
    updateBio(user: User, newBio: string): Promise<void>;
    updateAvatarVersion(user: User, version: number): Promise<void>;
    updateTheme(user: User, theme: string): Promise<void>;
    search(nick: string, page?: number, limit?: number): Promise<User[]>;
    delete(user: User): Promise<void>;
    excluir(user: User): Promise<void>;

}
