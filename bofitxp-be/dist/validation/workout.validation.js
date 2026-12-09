"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.workoutSessionSchema = void 0;
const yup = __importStar(require("yup"));
exports.workoutSessionSchema = yup
    .object({
    clientId: yup.string().trim().min(1).required(),
    routineId: yup.string().trim().nullable().optional(),
    startedAt: yup.date().required(),
    endedAt: yup.date().required(),
    entries: yup
        .array()
        .of(yup.object({
        exerciseId: yup.string().trim().min(1).required(),
        exerciseName: yup.string().trim().min(1).required(),
        order: yup.number().integer().min(0).required(),
        sets: yup
            .array()
            .of(yup.object({
            setNumber: yup.number().integer().min(1).required(),
            reps: yup.number().integer().min(1).max(100).required(),
            weightKg: yup
                .number()
                .min(0)
                .max(500)
                .test("half-step", "Weight must use 0.5 kg increments", (value) => value === undefined ||
                Math.abs(value * 2 - Math.round(value * 2)) < 0.0001)
                .required(),
            completed: yup.boolean().required(),
        }))
            .min(1)
            .max(20)
            .required(),
    }))
        .min(1)
        .max(30)
        .required(),
})
    .test("ended-after-started", "endedAt must be after startedAt", function (value) {
    if (!value.startedAt || !value.endedAt)
        return true;
    return value.endedAt.getTime() > value.startedAt.getTime();
})
    .test("completed-set", "At least one set must be completed", function (value) {
    return Boolean(value.entries?.some((entry) => entry.sets?.some((set) => set.completed)));
});
