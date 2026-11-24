import { Schema, model, Document } from "mongoose";

export interface ILocale extends Document {
  name: string;
  category: string;
  environment: string;
  description: string;
  lastEditedAt?: Date;
  location: {
    type: "Point";
    coordinates: [number, number];
  };
}

const ENVIRONMENTS_BY_CATEGORY: Record<string, string[]> = {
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

const LocaleSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 255 },
  category: {
    type: String,
    required: true,
    enum: Object.keys(ENVIRONMENTS_BY_CATEGORY),
  },
  environment: {
    type: String,
    required: true,
    enum: ["nature", "urban"],
    validate: {
      validator(this: ILocale, value: string) {
        return ENVIRONMENTS_BY_CATEGORY[this.category]?.includes(value) ?? true;
      },
      message: "ambiente incompatível com a categoria",
    },
  },
  description: { type: String, required: true, trim: true, maxlength: 200 },
  lastEditedAt: { type: Date },
  location: {
    type: { type: String, enum: ["Point"], required: true, default: "Point" },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator: ([lon, lat]: number[] = []) =>
          Number.isFinite(lon) &&
          Number.isFinite(lat) &&
          Math.abs(lon) <= 180 &&
          Math.abs(lat) <= 90,
        message: "coordenada inválida (lat/lon ausentes ou fora do intervalo)",
      },
    },
  },
});

LocaleSchema.index({ location: "2dsphere" });

export default model<ILocale>("Locale", LocaleSchema);
