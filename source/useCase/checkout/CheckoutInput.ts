import User from "../../domain/entity/User";

export default interface CheckoutInput {

    user: User;
    featureKey: string;

}
