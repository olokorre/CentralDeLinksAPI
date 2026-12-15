import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import AvatarRepository from "../../domain/repository/AvatarRepository";
import UserRepository from "../../domain/repository/UserRepository";
import Avatar from "../../domain/entity/Avatar";
import ValidationError from "../../domain/error/ValidationError";
import UploadAvatarInput from "./UploadAvatarInput";
import UploadAvatarOutput from "./UploadAvatarOutput";

export default class UploadAvatar {

    protected avatarRepository: AvatarRepository;
    protected userRepository: UserRepository;

    constructor(repositoryFactory: RepositoryFactory) {
        this.avatarRepository = repositoryFactory.createAvatarRepository();
        this.userRepository = repositoryFactory.createUserRepository();
    }

    async execute(input: UploadAvatarInput): Promise<UploadAvatarOutput> {
        const { image } = input;
        if (typeof image !== "string" || !image.startsWith("data:")) throw new ValidationError("Image is required");
        const match = /^data:([^;,]+);base64,(.*)$/s.exec(image);
        if (!match) throw new ValidationError("Invalid image format");
        const mime = match[1];
        const payload = match[2];
        if (mime !== "image/png" && mime !== "image/jpeg" && mime !== "image/webp") throw new ValidationError("Image must be PNG, JPEG or WebP");
        const buffer = Buffer.from(payload, "base64");
        if (buffer.length === 0) throw new ValidationError("Invalid image format");
        if (buffer.length > 2 * 1024 * 1024) throw new ValidationError("Image must have at most 2MB");
        if (!this.matchesMagicBytes(buffer, mime)) throw new ValidationError("Image content does not match its type");
        await this.avatarRepository.save(new Avatar(input.user.id, mime, buffer.length, buffer));
        const version = input.user.avatarVersion + 1;
        await this.userRepository.updateAvatarVersion(input.user, version);
        return {
            avatarVersion: version
        };
    }

    protected matchesMagicBytes(buffer: Buffer, mime: string): boolean {
        if (mime === "image/png") {
            const png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
            if (buffer.length < png.length) return false;
            return png.every((byte, index) => buffer[index] === byte);
        }
        if (mime === "image/jpeg") {
            const jpeg = [0xFF, 0xD8, 0xFF];
            if (buffer.length < jpeg.length) return false;
            return jpeg.every((byte, index) => buffer[index] === byte);
        }
        if (mime === "image/webp") {
            if (buffer.length < 12) return false;
            const riff = buffer.toString("ascii", 0, 4) === "RIFF";
            const webp = buffer.toString("ascii", 8, 12) === "WEBP";
            return riff && webp;
        }
        return false;
    }

}
