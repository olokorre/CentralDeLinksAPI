import User from "../../domain/entity/User";

export default interface UploadAvatarInput {

    user: User;
    image: string;

}
