import Avatar from "../../../domain/entity/Avatar";
import AvatarRepository from "../../../domain/repository/AvatarRepository";
import NotFoundError from "../../../domain/error/NotFoundError";
import Connection from "../../database/Connection";

interface DataAvatar {

    user_id: string;
    mime: string;
    size: number;
    data: Buffer;
    updated_at: Date;

}

export default class AvatarRepositoryDatabase implements AvatarRepository {

    constructor(protected connection: Connection) {
    }

    async save(avatar: Avatar): Promise<void> {
        await this.connection.execute("insert into public.avatar (user_id, mime, size, data, updated_at) values ($1, $2, $3, $4, now()) on conflict (user_id) do update set mime = $2, size = $3, data = $4, updated_at = now()", [avatar.userId, avatar.mime, avatar.size, avatar.data]);
    }

    async findByUserId(userId: string): Promise<Avatar> {
        const [dataAvatar] = await this.connection.execute("select user_id, mime, size, data, updated_at from public.avatar where user_id = $1", [userId]);
        if (!dataAvatar) throw new NotFoundError("Avatar not found");
        return this.mount(dataAvatar);
    }

    async deleteByUserId(userId: string): Promise<void> {
        await this.connection.execute("delete from public.avatar where user_id = $1", [userId]);
    }

    async clear(): Promise<void> {
        await this.connection.execute("delete from public.avatar");
    }

    protected mount(dataAvatar: DataAvatar): Avatar {
        const { user_id, mime, size, data, updated_at } = dataAvatar;
        return new Avatar(user_id, mime, size, data, updated_at);
    }

}
