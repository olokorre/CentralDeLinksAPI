import RepositoryFactory from "../../domain/repository/RepositoryFactory";
import ChangePassword from "../../useCase/changePassword/ChangePassword";
import ChangePasswordInput from "../../useCase/changePassword/ChangePasswordInput";
import CreateUser from "../../useCase/createUser/CreateUser";
import CreateUserInput from "../../useCase/createUser/CreateUserInput";
import CreateUserOutput from "../../useCase/createUser/CreateUserOutput";
import GetOuserOutput from "../../useCase/getUser/GetOuserOutput";
import GetUser from "../../useCase/getUser/GetUser";
import GetUserInput from "../../useCase/getUser/GetUserInput";
import LoginUser from "../../useCase/loginUser/LoginUser";
import LoginUserInput from "../../useCase/loginUser/LoginUserInput";
import LoginUserOutput from "../../useCase/loginUser/LoginUserOutput";
import SearchUsers from "../../useCase/searchUsers/SearchUsers";
import SearchUsersInput from "../../useCase/searchUsers/SearchUsersInput";
import SearchUsersOutput from "../../useCase/searchUsers/SearchUsersOutput";
import GetFollowers from "../../useCase/getFollowers/GetFollowers";
import GetFollowersOutput from "../../useCase/getFollowers/GetFollowersOutput";
import GetFollowing from "../../useCase/getFollowing/GetFollowing";
import GetFollowingOutput from "../../useCase/getFollowing/GetFollowingOutput";
import DeleteAccount from "../../useCase/deleteAccount/DeleteAccount";

export default class UserController {

    constructor(protected repositoryFactory: RepositoryFactory) {
    }

    async createUser(input: CreateUserInput): Promise<CreateUserOutput> {
        const createUser = new CreateUser(this.repositoryFactory);
        return await createUser.execute(input);
    }

    async login(input: LoginUserInput): Promise<LoginUserOutput> {
        const loginUser = new LoginUser(this.repositoryFactory);
        return await loginUser.execute(input);
    }

    async changePassword(input: ChangePasswordInput): Promise<object> {
        const changePassword = new ChangePassword(this.repositoryFactory);
        await changePassword.execute(input);
        return {
            "message": "Password changed"
        }
    }

    async getUser(input: GetUserInput): Promise<GetOuserOutput> {
        const getUser = new GetUser();
        return await getUser.execute(input);
    }

    async search(input: SearchUsersInput): Promise<SearchUsersOutput[]> {
        const searchUsers = new SearchUsers(this.repositoryFactory);
        return await searchUsers.execute(input);
    }

    async getFollowers(input: any): Promise<GetFollowersOutput[]> {
        const getFollowers = new GetFollowers(this.repositoryFactory);
        return await getFollowers.execute({ user: input.user });
    }

    async getFollowing(input: any): Promise<GetFollowingOutput[]> {
        const getFollowing = new GetFollowing(this.repositoryFactory);
        return await getFollowing.execute({ user: input.user });
    }

    async deleteAccount(input: any): Promise<object> {
        const deleteAccount = new DeleteAccount(this.repositoryFactory);
        await deleteAccount.execute({ user: input.user });
        return { message: "Account deleted" };
    }

}
