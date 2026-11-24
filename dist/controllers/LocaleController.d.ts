import { LocaleService } from "../services/LocaleService.js";
import type { CreateLocaleBody, PaginationQuery, UpdateLocaleBody } from "../types/index.js";
export declare class LocaleController {
    private readonly locales;
    constructor(locales: LocaleService);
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
}
//# sourceMappingURL=LocaleController.d.ts.map