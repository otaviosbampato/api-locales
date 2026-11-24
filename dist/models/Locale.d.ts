import { Document } from "mongoose";
export interface ILocale extends Document {
    name: string;
    category: string;
    environment: string;
    description: string;
    location: {
        type: "Point";
        coordinates: [number, number];
    };
}
declare const _default: import("mongoose").Model<ILocale, {}, {}, {}, Document<unknown, {}, ILocale, {}, import("mongoose").DefaultSchemaOptions> & ILocale & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, ILocale & Required<{
    _id: import("mongoose").Types.ObjectId;
}> & {
    __v: number;
}>;
export default _default;
//# sourceMappingURL=Locale.d.ts.map