import { Schema, model } from "mongoose";
const ENVIRONMENTS_BY_CATEGORY = {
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
    name: { type: String, required: true, trim: true },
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
            validator(value) {
                return ENVIRONMENTS_BY_CATEGORY[this.category]?.includes(value) ?? true;
            },
            message: "ambiente incompatível com a categoria",
        },
    },
    description: { type: String, required: true, trim: true, maxlength: 200 },
    location: {
        type: { type: String, enum: ["Point"], required: true, default: "Point" },
        coordinates: {
            type: [Number],
            required: true,
            validate: {
                validator: ([lon, lat] = []) => Number.isFinite(lon) &&
                    Number.isFinite(lat) &&
                    Math.abs(lon) <= 180 &&
                    Math.abs(lat) <= 90,
                message: "coordenada inválida (lat/lon ausentes ou fora do intervalo)",
            },
        },
    },
});
LocaleSchema.index({ location: "2dsphere" });
export default model("Locale", LocaleSchema);
//# sourceMappingURL=Locale.js.map