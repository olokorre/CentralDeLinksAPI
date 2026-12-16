import User from "../../domain/entity/User";

export default interface DeleteAccountInput {
    user: User;
    senha: string;
}
