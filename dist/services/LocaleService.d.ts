import type { CreateLocaleBody, PaginationQuery, UpdateLocaleBody } from "../types/index.js";
export declare class LocaleService {
    private readonly logger;
    store(body: CreateLocaleBody): Promise<import("mongoose").Document<unknown, {}, import("../models/Locale.js").ILocale, {}, import("mongoose").DefaultSchemaOptions> & import("../models/Locale.js").ILocale & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    }>;
    index(query: PaginationQuery): Promise<{
        data: (import("mongoose").Document<unknown, {}, import("../models/Locale.js").ILocale, {}, import("mongoose").DefaultSchemaOptions> & import("../models/Locale.js").ILocale & Required<{
            _id: import("mongoose").Types.ObjectId;
        }> & {
            __v: number;
        } & {
            id: string;
        })[];
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    }>;
    show(id: string): Promise<import("mongoose").Document<unknown, {}, import("../models/Locale.js").ILocale, {}, import("mongoose").DefaultSchemaOptions> & import("../models/Locale.js").ILocale & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    }>;
    update(id: string, body: UpdateLocaleBody): Promise<import("mongoose").Document<unknown, {}, import("../models/Locale.js").ILocale, {}, import("mongoose").DefaultSchemaOptions> & import("../models/Locale.js").ILocale & Required<{
        _id: import("mongoose").Types.ObjectId;
    }> & {
        __v: number;
    } & {
        id: string;
    }>;
    private handleError;
}
//# sourceMappingURL=LocaleService.d.ts.map