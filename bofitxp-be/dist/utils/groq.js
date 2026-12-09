"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureGroqClient = exports.getGroqClient = void 0;
const groq_sdk_1 = __importDefault(require("groq-sdk"));
const getGroqClient = () => {
    const apiKey = process.env.GROQ_API_KEY?.trim();
    if (!apiKey) {
        return null;
    }
    return new groq_sdk_1.default({ apiKey });
};
exports.getGroqClient = getGroqClient;
const ensureGroqClient = () => {
    const client = (0, exports.getGroqClient)();
    if (!client) {
        throw new Error("GROQ_API_KEY is not configured. Set it in the server environment before generating AI quests.");
    }
    return client;
};
exports.ensureGroqClient = ensureGroqClient;
exports.default = exports.getGroqClient;
