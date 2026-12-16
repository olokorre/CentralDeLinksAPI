import ListPurchasesOutput from "../listPurchases/ListPurchasesOutput";

interface ExportAccountConta {

    nick: string;
    bio: string;
    criadoEm: string;
    tema: string;

}

interface ExportAccountLink {

    url: string;
    descricao: string;
    visibilidade: string;
    criadoEm: string;

}

interface ExportAccountSeguidores {

    seguindo: string[];
    seguidores: string[];

}

export default interface ExportAccountOutput {

    exportadoEm: string;
    conta: ExportAccountConta;
    links: ExportAccountLink[];
    seguidores: ExportAccountSeguidores;
    compras: ListPurchasesOutput;

}
