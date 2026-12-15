export default class Avatar {

    constructor(
        readonly userId: string,
        readonly mime: string,
        readonly size: number,
        readonly data: Buffer,
        readonly updatedAt: Date = new Date()
    ) {}

}
