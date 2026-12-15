import Avatar from "../entity/Avatar";

export default interface AvatarRepository {

    save(avatar: Avatar): Promise<void>;
    findByUserId(userId: string): Promise<Avatar>;
    deleteByUserId(userId: string): Promise<void>;
    clear(): Promise<void>;

}
