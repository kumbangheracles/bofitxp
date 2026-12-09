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
exports.createUserSchema = exports.updateUserSchema = exports.TARGET_FINALS = exports.GENDERS = void 0;
const yup = __importStar(require("yup"));
exports.GENDERS = ["pria", "wanita"];
exports.TARGET_FINALS = [
    "weight_loss",
    "muscle_gain",
    "maintain_fitness",
    "endurance",
];
exports.updateUserSchema = yup.object({
    fullName: yup.string().min(3).optional(),
    username: yup.string().min(3).max(30).optional(),
    email: yup.string().email().optional(),
    password: yup.string().min(8).optional(),
    currentPassword: yup.string().min(8).optional(),
    confirmPassword: yup.string().min(8).optional(),
    avatarUrl: yup.string().optional(),
    level: yup.number().integer().min(1).optional(),
    streak: yup.number().integer().min(0).optional(),
    xp: yup.number().integer().min(0).optional(),
});
exports.createUserSchema = yup.object({
    fullName: yup.string().min(3).required(),
    username: yup.string().min(3).max(30).required(),
    email: yup.string().email().required(),
    password: yup.string().min(8).required(),
    confirmPassword: yup
        .string()
        .oneOf([yup.ref("password")], "Password tidak sama")
        .required(),
    gender: yup.string().oneOf(exports.GENDERS).required(),
    age: yup.number().integer().min(10).max(100).required(),
    body_weight: yup.number().positive().required(),
    body_height: yup.number().integer().positive().required(),
    target_final: yup.string().oneOf(exports.TARGET_FINALS).default("maintain_fitness"),
    avatarUrl: yup.string().url().optional(),
    timezone: yup.string().optional(),
});
