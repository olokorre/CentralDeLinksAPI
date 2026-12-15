import { request } from "http";

import ExpressHttp from "../source/infra/http/ExpressHttp";
import ExpressAuth from "../source/infra/http/middleware/AuthExpress";
import MemoryRepositoryFactory from "../source/infra/repository/MemoryRepositoryFactory";
import Router from "../source/infra/http/Router";

const repositoryFactory = new MemoryRepositoryFactory();
const auth = new ExpressAuth(repositoryFactory);
const http = new ExpressHttp(auth);
const router = new Router(http, repositoryFactory);

const PORT = 5116;

function call(method: string, path: string, body?: object | string, headers: Record<string, string> = {}): Promise<{ status: number, data: any }> {
    return new Promise((resolve, reject) => {
        const payload = body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body);
        const req = request({
            host: "localhost",
            port: PORT,
            path,
            method,
            agent: false,
            headers: {
                ...(payload ? { "content-type": "application/json", "content-length": Buffer.byteLength(payload).toString() } : {}),
                ...headers
            }
        }, response => {
            let raw = "";
            response.on("data", chunk => raw += chunk);
            response.on("end", () => {
                let data: any;
                try {
                    data = JSON.parse(raw);
                } catch {
                    data = raw;
                }
                resolve({ status: response.statusCode ?? 0, data });
            });
        });
        req.on("error", reject);
        if (payload) req.write(payload);
        req.end();
    });
}

beforeAll(async function () {
    router.init();
    await http.listen(PORT);
});

afterAll(async function () {
    await http.close();
});

async function register(nick: string): Promise<string> {
    const response = await call("POST", "/auth/register", { nick, password: "password" });
    expect(response.status).toBe(200);
    return response.data.accessToken;
}

async function setBio(token: string, bio: string): Promise<void> {
    const response = await call("PATCH", "/profile", { bio }, { "access-token": token });
    expect(response.status).toBe(200);
}

async function addLink(token: string, url: string, description: string): Promise<string> {
    const response = await call("POST", "/links/add", { url, description }, { "access-token": token });
    expect(response.status).toBe(200);
    return response.data.id;
}

async function setVisibility(token: string, linkId: string, isPublic: boolean): Promise<void> {
    const response = await call("PUT", "/links/change-visibility", { linkId, isPublic }, { "access-token": token });
    expect(response.status).toBe(200);
}

test("Deve listar usuarios com link publico ou bio e ocultar contas vazias", async function () {
    const publicToken = await register("explorar_com_link_publico");
    const publicLink = await addLink(publicToken, "https://explorar-publico.example.com/", "Link publico");
    await setVisibility(publicToken, publicLink, true);

    const emptyToken = await register("explorar_conta_vazia");
    expect(emptyToken).toBeTruthy();

    const bioToken = await register("explorar_so_com_bio");
    await setBio(bioToken, "Somente uma bio preenchida");

    const response = await call("GET", "/user/discover");
    expect(response.status).toBe(200);
    const nicks = response.data.map((item: any) => item.nick);
    expect(nicks).toContain("explorar_com_link_publico");
    expect(nicks).toContain("explorar_so_com_bio");
    expect(nicks).not.toContain("explorar_conta_vazia");

    const publicItem = response.data.find((item: any) => item.nick === "explorar_com_link_publico");
    expect(publicItem.publicLinksCount).toBe(1);
    expect(typeof publicItem.avatarVersion).toBe("number");
    expect(typeof publicItem.bio).toBe("string");
});

test("Nao deve listar usuario cujo unico link e privado e sem bio", async function () {
    const privateToken = await register("explorar_link_privado");
    const privateLink = await addLink(privateToken, "https://explorar-privado.example.com/", "Link privado");
    await setVisibility(privateToken, privateLink, false);

    const response = await call("GET", "/user/discover");
    expect(response.status).toBe(200);
    const nicks = response.data.map((item: any) => item.nick);
    expect(nicks).not.toContain("explorar_link_privado");
});

test("Deve ordenar por publicLinksCount decrescente", async function () {
    const manyToken = await register("explorar_muitos_links");
    for (const index of [1, 2, 3]) {
        const link = await addLink(manyToken, `https://explorar-muitos-${index}.example.com/`, `Link ${index}`);
        await setVisibility(manyToken, link, true);
    }

    const fewToken = await register("explorar_poucos_links");
    const fewLink = await addLink(fewToken, "https://explorar-poucos.example.com/", "Unico link");
    await setVisibility(fewToken, fewLink, true);

    const response = await call("GET", "/user/discover?limit=100");
    expect(response.status).toBe(200);
    const relevant = response.data.filter((item: any) => ["explorar_muitos_links", "explorar_poucos_links"].includes(item.nick));
    expect(relevant.map((item: any) => item.nick)).toEqual(["explorar_muitos_links", "explorar_poucos_links"]);
    expect(relevant[0].publicLinksCount).toBe(3);
    expect(relevant[1].publicLinksCount).toBe(1);
});

test("Deve paginar os resultados", async function () {
    const token = await register("explorar_paginacao");
    await setBio(token, "Bio para paginacao");

    const firstPage = await call("GET", "/user/discover?page=1&limit=2");
    expect(firstPage.status).toBe(200);
    expect(firstPage.data).toHaveLength(2);

    const secondPage = await call("GET", "/user/discover?page=2&limit=2");
    expect(secondPage.status).toBe(200);
    expect(secondPage.data).toHaveLength(2);

    const firstPageNicks = firstPage.data.map((item: any) => item.nick);
    const secondPageNicks = secondPage.data.map((item: any) => item.nick);
    expect(firstPageNicks.filter((nick: string) => secondPageNicks.includes(nick))).toEqual([]);
});

test("Deve usar limite e pagina padrao quando nao informados", async function () {
    const response = await call("GET", "/user/discover");
    expect(response.status).toBe(200);
    expect(response.data.length).toBeLessThanOrEqual(10);
});

test("Deve excluir o proprio viewer quando autenticado", async function () {
    const token = await register("explorar_viewer");
    await setBio(token, "Bio do viewer");

    const anonymousResponse = await call("GET", "/user/discover");
    expect(anonymousResponse.status).toBe(200);
    expect(anonymousResponse.data.map((item: any) => item.nick)).toContain("explorar_viewer");

    const authenticatedResponse = await call("GET", "/user/discover", undefined, { "access-token": token });
    expect(authenticatedResponse.status).toBe(200);
    expect(authenticatedResponse.data.map((item: any) => item.nick)).not.toContain("explorar_viewer");
});

test("Deve rejeitar pagina e limite invalidos", async function () {
    const invalidPage = await call("GET", "/user/discover?page=0");
    expect(invalidPage.status).toBe(422);

    const invalidLimit = await call("GET", "/user/discover?limit=0");
    expect(invalidLimit.status).toBe(422);
});
