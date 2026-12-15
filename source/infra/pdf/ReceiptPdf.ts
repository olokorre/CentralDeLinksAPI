import PDFDocument from "pdfkit";

export interface ReceiptData {

    paymentId: string;
    status: string;
    paidAt: Date;
    nick: string | null;
    itemTitle: string;
    amountCents: number;
    method: string;
    provider: string;
    transactionId: string;

}

const BRAND_BLUE = "#0B5FFF";
const BRAND_GREEN = "#12B76A";
const DARK = "#111827";
const GRAY = "#6B7280";
const LINE = "#D1D5DB";
const REFUND_RED = "#DC2626";

function formatDate(date: Date): string {
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${day}/${month}/${year} ${hours}:${minutes}`;
}

function formatAmount(amountCents: number): string {
    return "R$ " + (amountCents / 100).toFixed(2).replace(".", ",");
}

export function buildReceiptPdf(dados: ReceiptData): Buffer {
    const doc = new PDFDocument({ size: "A4", margin: 50 });

    doc.fillColor(BRAND_BLUE).font("Helvetica-Bold").fontSize(18);
    doc.text("Central ", { continued: true });
    doc.fillColor(BRAND_GREEN).text("de Links");
    doc.fillColor(DARK).fontSize(14).text("Recibo de Pagamento");
    doc.moveDown(0.5);

    if (dados.status === "REFUNDED") {
        doc.fillColor(REFUND_RED).font("Helvetica-Bold").fontSize(12).text("REEMBOLSADO");
        doc.moveDown(0.5);
    }

    doc.fillColor(DARK).font("Helvetica-Bold").fontSize(11).text("Emitido por");
    doc.font("Helvetica").fontSize(10);
    doc.text("53.068.459 ANDREI RUAN STEFFENS");
    doc.text("CNPJ: 53.068.459/0001-93");
    doc.text("Endereço: Rua Jonas Ramos, 240, Apto 302, Centro");
    doc.text("Concórdia/SC - CEP 89700-146");
    doc.moveDown(0.75);

    const separatorY = doc.y;
    doc.moveTo(50, separatorY).lineTo(545.28, separatorY).strokeColor(LINE).lineWidth(1).stroke();
    doc.moveDown(0.75);

    doc.fillColor(DARK).font("Helvetica").fontSize(10);
    doc.text(`Pagamento: ${dados.paymentId}`);
    doc.text(`Data do pagamento: ${formatDate(dados.paidAt)}`);
    if (dados.nick) doc.text(`Cliente: @${dados.nick}`);
    doc.text(`Item: ${dados.itemTitle}`);
    doc.text(`Valor: ${formatAmount(dados.amountCents)}`);
    doc.text(`Método: ${dados.method}`);
    doc.text(`Provedor: ${dados.provider}`);
    doc.text(`Identificação da transação: ${dados.transactionId}`);

    doc.fontSize(9).fillColor(GRAY).text(
        "Este comprovante comprova o pagamento e nao substitui nota fiscal de serviço.",
        50,
        790,
        { width: 495.28, align: "left" }
    );

    doc.end();

    const chunks: Buffer[] = [];
    let chunk: Buffer | null;
    while ((chunk = doc.read() as Buffer | null) !== null) chunks.push(chunk);
    return Buffer.concat(chunks);
}
