export default interface ProcessAbacateWebhookInput {

    rawBody: Buffer;
    signature?: string;
    webhookSecret?: string;

}
