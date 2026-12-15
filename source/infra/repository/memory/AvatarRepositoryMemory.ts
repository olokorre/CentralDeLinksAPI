import Avatar from "../../../domain/entity/Avatar";
import AvatarRepository from "../../../domain/repository/AvatarRepository";
import NotFoundError from "../../../domain/error/NotFoundError";

export default class AvatarRepositoryMemory implements AvatarRepository {

    private avatars: Avatar[];

    constructor() {
        this.avatars = [];
    }

    async save(avatar: Avatar): Promise<void> {
        const index = this.avatars.findIndex(existentAvatar => existentAvatar.userId === avatar.userId);
        if (index >= 0) this.avatars[index] = avatar;
        else this.avatars.push(avatar);
    }

    async findByUserId(userId: string): Promise<Avatar> {
        const avatar = this.avatars.find(avatar => avatar.userId === userId);
        if (!avatar) throw new NotFoundError("Avatar not found");
        return avatar;
    }

    async deleteByUserId(userId: string): Promise<void> {
        const index = this.avatars.findIndex(avatar => avatar.userId === userId);
        if (index >= 0) this.avatars.splice(index, 1);
    }

    async clear(): Promise<void> {
        const totalAvatars = this.avatars.length;
        for (let i = 0; i < totalAvatars; i++)
            this.avatars.pop();
    }

}
