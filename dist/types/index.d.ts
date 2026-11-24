export interface CreateLocaleBody {
    name: string;
    category: string;
    environment: string;
    description: string;
    lat: string | number | null | undefined;
    lon: string | number | null | undefined;
}
export interface UpdateLocaleBody extends CreateLocaleBody {
}
export interface LocaleParams {
    id: string;
}
export interface PaginationQuery {
    page?: string | number;
    limit?: string | number;
}
//# sourceMappingURL=index.d.ts.map