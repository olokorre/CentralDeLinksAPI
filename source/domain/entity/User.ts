import { v4 as uuid } from "uuid";

export default class User {

    readonly id: string;
    readonly password: string;

    constructor(readonly nick: string, password: string, id?: string, readonly bio: string = "", readonly avatarVersion: number = 0, readonly createdAt: Date = new Date(), readonly theme: string = "default", readonly excluidoEm: Date | null = null) {
        if (!id) id = uuid();
        this.id = id;
        this.password = password;
    }

    anonimizar(novoNick: string, novoHashDeSenha: string, agora: Date): User {
        return new User(novoNick, novoHashDeSenha, this.id, "", this.avatarVersion, this.createdAt, "default", agora);
    }

}
