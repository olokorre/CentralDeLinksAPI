export default class PaymentGatewayError extends Error {

    readonly status: number = 502;

    constructor(message: string) {
        super(message);
        this.name = "PaymentGatewayError";
    }

}
