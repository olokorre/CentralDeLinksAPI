interface PurchaseItem {

    featureKey: string;
    grantedAt: string;

}

interface PurchasePayment {

    id: string;
    featureKey: string;
    amountCents: number;
    status: string;
    paidAt: string | null;
    createdAt: string;

}

export default interface ListPurchasesOutput {

    items: PurchaseItem[];
    payments: PurchasePayment[];

}
