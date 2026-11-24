import { z } from "zod";

export const CATEGORIES = [
  "trail",
  "waterfall",
  "peak",
  "camp_site",
  "viewpoint",
  "beach",
  "nature_reserve",
  "lake",
  "park",
  "botanical_garden",
] as const;

export const ENVIRONMENTS_BY_CATEGORY: Record<
  (typeof CATEGORIES)[number],
  ("nature" | "urban")[]
> = {
  trail: ["nature"],
  waterfall: ["nature"],
  peak: ["nature"],
  camp_site: ["nature"],
  viewpoint: ["nature", "urban"],
  beach: ["nature", "urban"],
  nature_reserve: ["nature", "urban"],
  lake: ["nature", "urban"],
  park: ["urban"],
  botanical_garden: ["urban"],
};

export const localeInputSchema = z
  .object({
    name: z.string().trim().min(1).max(255),
    category: z.enum(CATEGORIES),
    environment: z.enum(["nature", "urban"]),
    description: z.string().trim().min(1).max(200),
    lat: z.number().finite().min(-90).max(90),
    lon: z.number().finite().min(-180).max(180),
  })
  .strict()
  .superRefine(({ category, environment }, context) => {
    if (!ENVIRONMENTS_BY_CATEGORY[category].includes(environment)) {
      context.addIssue({
        code: "custom",
        path: ["environment"],
        message: "ambiente incompatível com a categoria",
      });
    }
  });

export type LocaleInput = z.infer<typeof localeInputSchema>;

export const localeIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Identificador inválido");

const pageSchema = z
  .unknown()
  .transform((value) => {
    if (
      (typeof value === "number" && Number.isInteger(value)) ||
      (typeof value === "string" && /^\d+$/.test(value))
    ) {
      const page = Number(value);
      if (page >= 1) return page;
    }
    return 1;
  });

const limitSchema = z
  .unknown()
  .transform((value) => {
    if (
      (typeof value === "number" && Number.isInteger(value)) ||
      (typeof value === "string" && /^\d+$/.test(value))
    ) {
      const limit = Number(value);
      if (limit >= 1) return Math.min(limit, 100);
    }
    return 10;
  });

export const paginationSchema = z.object({
  page: pageSchema.optional(),
  limit: limitSchema.optional(),
});
