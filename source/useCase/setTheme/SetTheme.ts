import ValidationError from "../../domain/error/ValidationError";
import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import { THEME_KEYS } from "../../domain/store/Catalog";
import SetThemeInput from "./SetThemeInput";
import SetThemeOutput from "./SetThemeOutput";

export default class SetTheme {

    constructor(readonly repositoryFactory: RepositoryFactory) {
    }

    async execute(input: SetThemeInput): Promise<SetThemeOutput> {
        const { userId, themeKey } = input;
        if (typeof themeKey !== "string") throw new ValidationError("Tema inválido");
        if (themeKey !== "default") {
            if (!THEME_KEYS.includes("theme:" + themeKey)) throw new ValidationError("Tema inválido");
            const entitlementRepository = this.repositoryFactory.createEntitlementRepository();
            const [hasTheme, hasFounder] = await Promise.all([
                entitlementRepository.hasActive(userId, "theme:" + themeKey),
                entitlementRepository.hasActive(userId, "pack:founder")
            ]);
            if (!hasTheme && !hasFounder) throw new ValidationError("Você não possui este tema");
        }
        const userRepository = this.repositoryFactory.createUserRepository();
        const user = await userRepository.findById(userId);
        await userRepository.updateTheme(user, themeKey);
        return { themeKey };
    }

}
