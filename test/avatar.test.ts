import { request } from "http";

import ExpressHttp from "../source/infra/http/ExpressHttp";
import ExpressAuth from "../source/infra/http/middleware/AuthExpress";
import MemoryRepositoryFactory from "../source/infra/repository/MemoryRepositoryFactory";
import Router from "../source/infra/http/Router";

const repositoryFactory = new MemoryRepositoryFactory();
const auth = new ExpressAuth(repositoryFactory);
const http = new ExpressHttp(auth);
const router = new Router(http, repositoryFactory);

const PORT = 5119;

function call(method: string, path: string, body?: object | string, headers: Record<string, string> = {}): Promise<{ status: number, contentType: string | undefined, cacheControl: string | undefined, etag: string | undefined, data: any, raw: Buffer }> {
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
            const chunks: Buffer[] = [];
            response.on("data", chunk => chunks.push(Buffer.from(chunk)));
            response.on("end", () => {
                const raw = Buffer.concat(chunks);
                let data: any;
                try {
                    data = JSON.parse(raw.toString());
                } catch {
                    data = raw;
                }
                resolve({ status: response.statusCode ?? 0, contentType: response.headers["content-type"], cacheControl: response.headers["cache-control"] as string | undefined, etag: response.headers["etag"] as string | undefined, data, raw });
            });
        });
        req.on("error", reject);
        if (payload) req.write(payload);
        req.end();
    });
}

const PNG_1x1 = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
const JPEG_BYTES = Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF, 0xE0]), Buffer.from("fake jpeg body for testing")]);

function dataUrl(mime: string, buffer: Buffer): string {
    return `data:${mime};base64,${buffer.toString("base64")}`;
}

async function register(nick: string): Promise<string> {
    const response = await call("POST", "/auth/register", { nick, password: "password" });
    expect(response.status).toBe(200);
    return response.data.accessToken;
}

beforeAll(async function () {
    router.init();
    await http.listen(PORT);
});

afterAll(async function () {
    await http.close();
});

test("Deve fazer upload de um avatar PNG e incrementar a versao", async function () {
    const token = await register("avatar_png");
    const response = await call("POST", "/profile/avatar", { image: dataUrl("image/png", PNG_1x1) }, { "access-token": token });
    expect(response.status).toBe(200);
    expect(response.data.avatarVersion).toBe(1);
});

test("Deve servir a imagem de avatar enviada", async function () {
    const token = await register("avatar_serve");
    await call("POST", "/profile/avatar", { image: dataUrl("image/png", PNG_1x1) }, { "access-token": token });
    const response = await call("GET", "/profile/avatar_serve/avatar");
    expect(response.status).toBe(200);
    expect(response.contentType).toContain("image/png");
    expect(Buffer.compare(response.raw, PNG_1x1)).toBe(0);
});

test("Deve revalidar o avatar por ETag (304) e nao cachear imutavelmente", async function () {
    const token = await register("avatar_etag");
    await call("POST", "/profile/avatar", { image: dataUrl("image/png", PNG_1x1) }, { "access-token": token });
    const first = await call("GET", "/profile/avatar_etag/avatar");
    expect(first.status).toBe(200);
    expect(first.cacheControl).toBe("public, max-age=0, must-revalidate");
    expect(first.etag).toBe("\"1\"");
    const second = await call("GET", "/profile/avatar_etag/avatar", undefined, { "if-none-match": String(first.etag) });
    expect(second.status).toBe(304);
    expect(second.raw.length).toBe(0);
});

test("Deve atualizar o avatar para JPEG e servir os bytes novos", async function () {
    const token = await register("avatar_jpeg");
    await call("POST", "/profile/avatar", { image: dataUrl("image/png", PNG_1x1) }, { "access-token": token });
    const upload = await call("POST", "/profile/avatar", { image: dataUrl("image/jpeg", JPEG_BYTES) }, { "access-token": token });
    expect(upload.status).toBe(200);
    expect(upload.data.avatarVersion).toBe(2);
    const response = await call("GET", "/profile/avatar_jpeg/avatar");
    expect(response.status).toBe(200);
    expect(response.contentType).toContain("image/jpeg");
    expect(Buffer.compare(response.raw, JPEG_BYTES)).toBe(0);
});

test("Nao deve aceitar um mime nao permitido", async function () {
    const token = await register("avatar_mime");
    const response = await call("POST", "/profile/avatar", { image: dataUrl("text/plain", Buffer.from("hello")) }, { "access-token": token });
    expect(response.status).toBe(422);
    expect(response.data.error).toBe("Image must be PNG, JPEG or WebP");
});

test("Nao deve aceitar conteudo que nao bate com o tipo declarado", async function () {
    const token = await register("avatar_magic");
    const response = await call("POST", "/profile/avatar", { image: dataUrl("image/png", JPEG_BYTES) }, { "access-token": token });
    expect(response.status).toBe(422);
    expect(response.data.error).toBe("Image content does not match its type");
});

test("Nao deve aceitar imagem maior que 2MB", async function () {
    const token = await register("avatar_big");
    const big = Buffer.concat([PNG_1x1, Buffer.alloc(2 * 1024 * 1024)]);
    const response = await call("POST", "/profile/avatar", { image: dataUrl("image/png", big) }, { "access-token": token });
    expect(response.status).toBe(422);
    expect(response.data.error).toBe("Image must have at most 2MB");
});

test("Nao deve aceitar upload sem imagem", async function () {
    const token = await register("avatar_missing");
    const response = await call("POST", "/profile/avatar", {}, { "access-token": token });
    expect(response.status).toBe(422);
    expect(response.data.error).toBe("Image is required");
});

test("Deve retornar 404 para usuario sem avatar", async function () {
    await register("avatar_none");
    const response = await call("GET", "/profile/avatar_none/avatar");
    expect(response.status).toBe(404);
    expect(response.data.error).toBe("Avatar not found");
});

test("Deve retornar 404 para nick inexistente", async function () {
    const response = await call("GET", "/profile/nao_existe/avatar");
    expect(response.status).toBe(404);
    expect(response.data.error).toBe("User not found");
});

test("Nao deve permitir upload sem token", async function () {
    const response = await call("POST", "/profile/avatar", { image: dataUrl("image/png", PNG_1x1) });
    expect(response.status).toBe(403);
    expect(response.data.error).toBe("Token is required");
});
