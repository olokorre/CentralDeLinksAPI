import axios from "axios";

import PaymentGatewayError from "../../domain/error/PaymentGatewayError";

export interface TransparentPixData {

    id: string;
    status?: string;
    brCode?: string | null;
    brCodeBase64?: string | null;
    expiresAt?: string | null;

}

export interface TransparentCheckData {

    id: string;
    status?: string;
    expiresAt?: string | null;

}

export interface PaymentGateway {

    createTransparentPix(
        amountCents: number,
        description: string,
        externalId: string,
        metadata: Record<string, any>,
        expiresIn?: number
    ): Promise<TransparentPixData>;
    checkTransparent(chargeId: string): Promise<TransparentCheckData>;

}

export default class AbacatePayGateway implements PaymentGateway {

    protected getApiKey(): string {
        return process.env.ABACATEPAY_API_KEY ?? "";
    }

    protected getApiBase(): string {
        return (process.env.ABACATEPAY_API_BASE ?? "https://api.abacatepay.com").replace(/\/+$/, "");
    }

    protected async request(method: string, path: string, payload?: any): Promise<any> {
        const apiKey = this.getApiKey();
        if (!apiKey) throw new PaymentGatewayError("ABACATEPAY_API_KEY não configurada");
        const headers: Record<string, string> = {
            "Authorization": `Bearer ${apiKey}`,
            "Accept": "application/json",
            // A AbacatePay fica atrás do Cloudflare, que bloqueia requisições
            // sem User-Agent devolvendo HTTP 403 "error code: 1010".
            "User-Agent": "cdlink-api/1.0 (+https://github.com/olokorre/central-de-links)"
        };
        if (payload !== undefined) headers["Content-Type"] = "application/json";
        let response: any;
        try {
            response = await axios.request({
                method,
                url: `${this.getApiBase()}${path}`,
                headers,
                data: payload,
                timeout: 15000
            });
        } catch (error: any) {
            if (error?.response) {
                throw new PaymentGatewayError(`Erro HTTP ${error.response.status} na AbacatePay: ${this.describe(error.response.data)}`);
            }
            throw new PaymentGatewayError(`Erro de conexão com a AbacatePay: ${error?.message ?? error}`);
        }
        const data = response?.data;
        if (!data || typeof data !== "object") {
            throw new PaymentGatewayError(`Resposta inválida da AbacatePay: ${this.describe(data)}`);
        }
        return data;
    }

    protected describe(value: any): string {
        if (typeof value === "string") return value;
        try {
            return JSON.stringify(value);
        } catch {
            return String(value);
        }
    }

    async createTransparentPix(
        amountCents: number,
        description: string,
        externalId: string,
        metadata: Record<string, any>,
        expiresIn: number = 3600
    ): Promise<TransparentPixData> {
        const response = await this.request("POST", "/v2/transparents/create", {
            method: "PIX",
            data: {
                amount: amountCents,
                description,
                expiresIn,
                externalId,
                metadata
            }
        });
        const data = response.data;
        if (!data) throw new PaymentGatewayError(`Resposta sem dados da AbacatePay: ${this.describe(response)}`);
        return data;
    }

    async checkTransparent(chargeId: string): Promise<TransparentCheckData> {
        const response = await this.request("GET", `/v2/transparents/check?id=${encodeURIComponent(chargeId)}`);
        const data = response.data;
        if (!data) throw new PaymentGatewayError(`Resposta sem dados da AbacatePay: ${this.describe(response)}`);
        return data;
    }

}
