export interface StoreItem {
    featureKey: string;
    title: string;
    description: string;
    priceCents: number;
}

export const PACK_FOUNDER_FEATURES = [
    "brand:remove",
    "qr:custom",
    "badge:supporter",
    "badge:founder",
    "theme:aurora",
    "theme:oceano",
    "theme:grafite"
];

export const THEME_KEYS = ["theme:aurora", "theme:oceano", "theme:grafite"];

export const CATALOG: StoreItem[] = [
    {
        featureKey: "theme:aurora",
        title: "Tema Aurora",
        description: "Tema claro com tons de aurora para o seu perfil público.",
        priceCents: 990
    },
    {
        featureKey: "theme:oceano",
        title: "Tema Oceano",
        description: "Tema azul profundo para o seu perfil público.",
        priceCents: 990
    },
    {
        featureKey: "theme:grafite",
        title: "Tema Grafite",
        description: "Tema escuro minimalista para o seu perfil público.",
        priceCents: 990
    },
    {
        featureKey: "brand:remove",
        title: "Remover marca",
        description: "Remove o rodapé \"Feito com Central de Links\" do seu perfil público.",
        priceCents: 1490
    },
    {
        featureKey: "qr:custom",
        title: "QR code personalizado",
        description: "QR code do seu perfil público com as cores da Central.",
        priceCents: 990
    },
    {
        featureKey: "badge:supporter",
        title: "Selo de apoiador",
        description: "Selo de apoiador ao lado do seu nick no perfil público.",
        priceCents: 1990
    },
    {
        featureKey: "pack:founder",
        title: "Pacote Fundador",
        description: "Todos os itens do lote 1, o selo de fundador e os temas futuros.",
        priceCents: 9990
    }
];

export function findCatalogItem(featureKey: string): StoreItem | undefined {
    return CATALOG.find(item => item.featureKey === featureKey);
}

// Regra de implicacao: quem tem o pacote fundador tem todos os temas, inclusive
// os que forem lancados depois (por isso a checagem por prefixo "theme:").
export function isCoveredByFounder(featureKey: string): boolean {
    return featureKey.startsWith("theme:");
}
