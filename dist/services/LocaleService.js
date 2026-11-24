var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var LocaleService_1;
import { BadRequestException, ConflictException, HttpException, Injectable, InternalServerErrorException, Logger, NotFoundException, } from "@nestjs/common";
import { Error as MongooseError } from "mongoose";
import Locale from "../models/Locale.js";
const DUPLICATE_RADIUS_METERS = Number(process.env.DUPLICATE_RADIUS_METERS) || 100;
const normalizeName = (name) => name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
const toCoordinate = (value) => value === null || value === undefined || value === "" ? NaN : Number(value);
let LocaleService = LocaleService_1 = class LocaleService {
    constructor() {
        this.logger = new Logger(LocaleService_1.name);
    }
    async store(body) {
        try {
            const { name, category, environment, description, lat, lon } = body;
            const locale = new Locale({
                name,
                category,
                environment,
                description,
                location: {
                    type: "Point",
                    coordinates: [toCoordinate(lon), toCoordinate(lat)],
                },
            });
            await locale.validate();
            const nearby = await Locale.find({
                category: locale.category,
                location: {
                    $near: {
                        $geometry: {
                            type: "Point",
                            coordinates: locale.location.coordinates,
                        },
                        $maxDistance: DUPLICATE_RADIUS_METERS,
                    },
                },
            }).select("name");
            if (nearby.some((other) => normalizeName(other.name) === normalizeName(locale.name))) {
                throw new ConflictException({ error: "Duplicate locale!" });
            }
            await locale.save();
            return locale;
        }
        catch (error) {
            this.handleError(error);
        }
    }
    async index(query) {
        const page = Math.max(parseInt(String(query.page), 10) || 1, 1);
        const limit = Math.min(Math.max(parseInt(String(query.limit), 10) || 10, 1), 100);
        try {
            const [data, total] = await Promise.all([
                Locale.find()
                    .sort({ _id: 1 })
                    .skip((page - 1) * limit)
                    .limit(limit),
                Locale.countDocuments(),
            ]);
            return { data, page, limit, total, totalPages: Math.ceil(total / limit) };
        }
        catch (error) {
            this.handleError(error);
        }
    }
    async show(id) {
        try {
            const locale = await Locale.findById(id);
            if (!locale) {
                throw new NotFoundException({ error: "Locale not found!" });
            }
            return locale;
        }
        catch (error) {
            this.handleError(error, true);
        }
    }
    async update(id, body) {
        try {
            const { name, category, environment, description, lat, lon } = body;
            const locale = await Locale.findById(id);
            if (!locale) {
                throw new NotFoundException({ error: "Locale not found!" });
            }
            locale.name = name;
            locale.category = category;
            locale.environment = environment;
            locale.description = description;
            locale.location = {
                type: "Point",
                coordinates: [toCoordinate(lon), toCoordinate(lat)],
            };
            await locale.validate();
            await locale.save();
            return locale;
        }
        catch (error) {
            this.handleError(error, true);
        }
    }
    handleError(error, handleCastError = false) {
        if (error instanceof HttpException) {
            throw error;
        }
        if (handleCastError && error instanceof MongooseError.CastError) {
            throw new BadRequestException({ error: "Invalid ID!" });
        }
        if (error instanceof MongooseError.ValidationError) {
            throw new BadRequestException({ error: "Validation error" });
        }
        this.logger.error("Erro ao processar local", error);
        throw new InternalServerErrorException({ error: "Internal error" });
    }
};
LocaleService = LocaleService_1 = __decorate([
    Injectable()
], LocaleService);
export { LocaleService };
//# sourceMappingURL=LocaleService.js.map