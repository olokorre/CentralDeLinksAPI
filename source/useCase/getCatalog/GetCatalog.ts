import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import { CATALOG, isCoveredByFounder } from "../../domain/store/Catalog";
import GetCatalogInput from "./GetCatalogInput";
import StoreItemOutput from "./GetCatalogOutput";

export default class GetCatalog {

    constructor(readonly repositoryFactory: RepositoryFactory) {
    }

    async execute(input: GetCatalogInput): Promise<StoreItemOutput[]> {
        let hasFounder = false;
        if (input.viewerId) {
            const entitlementRepository = this.repositoryFactory.createEntitlementRepository();
            hasFounder = await entitlementRepository.hasActive(input.viewerId, "pack:founder");
        }
        const items: StoreItemOutput[] = [];
        for (const item of CATALOG) {
            let owned = false;
            if (input.viewerId) {
                const entitlementRepository = this.repositoryFactory.createEntitlementRepository();
                owned = await entitlementRepository.hasActive(input.viewerId, item.featureKey);
                if (!owned && hasFounder && isCoveredByFounder(item.featureKey)) owned = true;
            }
            items.push({
                featureKey: item.featureKey,
                title: item.title,
                description: item.description,
                priceCents: item.priceCents,
                owned
            });
        }
        return items;
    }

}
