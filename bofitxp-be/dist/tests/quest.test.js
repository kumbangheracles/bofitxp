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
process.env.GROQ_API_KEY = process.env.GROQ_API_KEY ?? "test-key";
const userQuest_service_1 = require("../services/userQuest.service");
describe("UserQuestService streak and challenge evaluation", () => {
    test("mengembalikan konfigurasi Groq yang aman ketika API key tidak tersedia", async () => {
        const previousKey = process.env.GROQ_API_KEY;
        delete process.env.GROQ_API_KEY;
        jest.resetModules();
        const { getGroqClient } = await Promise.resolve().then(() => __importStar(require("../utils/groq")));
        expect(getGroqClient()).toBeNull();
        if (previousKey) {
            process.env.GROQ_API_KEY = previousKey;
        }
    });
    test("mengaktifkan combo x2 setelah 3 quest daily berturut-turut", () => {
        const service = new userQuest_service_1.UserQuestService();
        const result = service.resolveQuestEvent({
            userLevel: 2,
            recentCompletedCount: 3,
            questDifficulty: "easy",
            questCategory: "daily",
            lastQuestCompletedAt: new Date(Date.now() - 1000 * 60 * 60),
        });
        expect(result.streak.triggered).toBe(true);
        expect(result.streak.multiplier).toBe(2);
        expect(result.toast?.title).toBe("🔥 Combo Streak x2");
    });
    test("mengaktifkan challenge x3 untuk special atau quest hard di atas kemampuan user", () => {
        const service = new userQuest_service_1.UserQuestService();
        const result = service.resolveQuestEvent({
            userLevel: 1,
            recentCompletedCount: 1,
            questDifficulty: "hard",
            questCategory: "special",
            lastQuestCompletedAt: new Date(Date.now() - 1000 * 60 * 30),
        });
        expect(result.challenge.triggered).toBe(true);
        expect(result.challenge.multiplier).toBe(3);
        expect(result.toast?.title).toBe("⚡ Challenge Boost x3");
    });
    test("harus merefresh daily quest saat hari baru dimulai", () => {
        const service = new userQuest_service_1.UserQuestService();
        const now = new Date("2026-11-10T09:00:00.000Z");
        const result = service.shouldRegenerateQuestCategory([
            {
                createdAt: new Date("2026-11-09T08:00:00.000Z"),
            },
        ], "daily", now);
        expect(result).toBe(true);
    });
    test("harus merefresh weekly quest saat minggu baru dimulai", () => {
        const service = new userQuest_service_1.UserQuestService();
        const now = new Date("2026-11-10T09:00:00.000Z");
        const result = service.shouldRegenerateQuestCategory([
            {
                createdAt: new Date("2026-11-02T10:00:00.000Z"),
            },
        ], "weekly", now);
        expect(result).toBe(true);
    });
});
