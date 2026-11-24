export interface CreateLocaleBody {
  name: string;
  category:
    | "trail"
    | "waterfall"
    | "peak"
    | "camp_site"
    | "viewpoint"
    | "beach"
    | "nature_reserve"
    | "lake"
    | "park"
    | "botanical_garden";
  environment: "nature" | "urban";
  description: string;
  lat: number;
  lon: number;
}

export interface UpdateLocaleBody extends CreateLocaleBody {}

export interface LocaleParams {
  id: string;
}

export interface PaginationQuery {
  page?: string | number;
  limit?: string | number;
}
