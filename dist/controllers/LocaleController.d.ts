import { Request, Response } from "express";
import { CreateLocaleBody, UpdateLocaleBody, LocaleParams, PaginationQuery } from "../types/index.js";
declare class LocaleController {
    store(req: Request<{}, {}, CreateLocaleBody>, res: Response): Promise<Response>;
    index(req: Request<{}, {}, {}, PaginationQuery>, res: Response): Promise<Response>;
    show(req: Request<LocaleParams>, res: Response): Promise<Response>;
    update(req: Request<LocaleParams, {}, UpdateLocaleBody>, res: Response): Promise<Response>;
}
declare const _default: LocaleController;
export default _default;
//# sourceMappingURL=LocaleController.d.ts.map