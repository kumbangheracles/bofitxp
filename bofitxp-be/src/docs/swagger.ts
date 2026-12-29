import fs from "fs";
import path from "path";
import swaggerAutogen from "swagger-autogen";

const doc = {
  info: {
    version: "v0.0.1",
    title: "BofitXP API Documentation",
    description: "Dokumentasi API untuk backend BofitXP.",
  },
  tags: [
    { name: "Auth", description: "Autentikasi dan akun user" },
    { name: "User", description: "Pengelolaan profil dan email user" },
    { name: "User Quests", description: "Quest dan progress user" },
    {
      name: "Custom Routine Exercise",
      description: "Custom routine exercise pribadi per user",
    },
    { name: "Workout", description: "Sesi latihan dan riwayat workout" },
    {
      name: "Exercise",
      description: "Performa dan progres latihan individual",
    },
    {
      name: "Streak",
      description: "Status streak harian, freeze, dan aktivitas",
    },
    {
      name: "Summary",
      description: "Ringkasan aktivitas mingguan",
    },
    {
      name: "Push",
      description: "Registrasi dan pencabutan token push perangkat",
    },
  ],
  servers: [
    {
      url: "http://localhost:3000/api",
      description: "Local Server",
    },
  ],

  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
      },
    },
    schemas: {
      RegisterRequest: {
        type: "object",
        required: [
          "fullName",
          "username",
          "email",
          "password",
          "confirmPassword",
          "gender",
        ],
        properties: {
          fullName: { type: "string", example: "Ahmad Herkal" },
          username: { type: "string", example: "ahmadherkal" },
          email: { type: "string", example: "user@example.com" },
          password: { type: "string", example: "Password123!" },
          confirmPassword: { type: "string", example: "Password123!" },
          gender: { type: "string", enum: ["pria", "wanita"] },
        },
      },
      LoginRequest: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: { type: "string", example: "user@example.com" },
          password: { type: "string", example: "Password123!" },
        },
      },
      ActivationRequest: {
        type: "object",
        required: ["activationCode"],
        properties: {
          activationCode: { type: "string", example: "ABC123" },
        },
      },
      ResendActivationRequest: {
        type: "object",
        required: ["email"],
        properties: {
          email: { type: "string", example: "user@example.com" },
        },
      },
      OtpRequest: {
        type: "object",
        required: ["email"],
        properties: {
          email: { type: "string", example: "user@example.com" },
        },
      },
      EmailChangeRequest: {
        type: "object",
        required: ["email"],
        properties: {
          email: { type: "string", example: "newemail@example.com" },
        },
      },
      ConfirmEmailChangeRequest: {
        type: "object",
        required: ["email", "otp"],
        properties: {
          email: { type: "string", example: "newemail@example.com" },
          otp: { type: "string", example: "123456" },
        },
      },
      ChangePasswordRequest: {
        type: "object",
        required: ["currentPassword", "newPassword", "confirmPassword"],
        properties: {
          currentPassword: { type: "string", example: "OldPassword123!" },
          newPassword: { type: "string", example: "NewPassword123!" },
          confirmPassword: { type: "string", example: "NewPassword123!" },
        },
      },
      UserUpdateRequest: {
        type: "object",
        properties: {
          fullName: { type: "string", example: "Ahmad Herkal" },
          username: { type: "string", example: "ahmadherkal" },
          email: { type: "string", example: "user@example.com" },
          gender: { type: "string", enum: ["pria", "wanita"] },
          age: { type: "number", example: 22 },
          body_weight: { type: "number", example: 70 },
          body_height: { type: "number", example: 170 },
          target_final: { type: "string", example: "weight_loss" },
          password: { type: "string", example: "Password123!" },
          currentPassword: { type: "string", example: "OldPassword123!" },
          confirmPassword: { type: "string", example: "NewPassword123!" },
        },
      },

      FaqCreateRequest: {
        type: "object",
        required: ["question", "answer"],
        properties: {
          question: {
            type: "string",
            example: "Apa itu BoFitXP?",
          },
          answer: {
            type: "string",
            example:
              "BoFitXP adalah aplikasi fitness berbasis gamifikasi untuk membantu pengguna membangun kebiasaan hidup sehat.",
          },
          status: {
            type: "boolean",
            example: true,
          },
        },
      },

      FaqUpdateRequest: {
        type: "object",
        properties: {
          question: {
            type: "string",
            example: "Bagaimana cara mendapatkan XP?",
          },
          answer: {
            type: "string",
            example:
              "Pengguna mendapatkan XP dengan menyelesaikan quest harian, mingguan, dan special.",
          },
          status: {
            type: "boolean",
            example: true,
          },
        },
      },
    },
  },
};

const outputFile = path.resolve(__dirname, "./swagger_output.json");
const endpointsFiles = [path.resolve(__dirname, "../routes/api.ts")];

swaggerAutogen({ openapi: "3.0.0" })(outputFile, endpointsFiles, doc)
  .then(() => {
    const generated = JSON.parse(fs.readFileSync(outputFile, "utf-8"));

    Object.entries(generated.paths ?? {}).forEach(([route, methods]) => {
      const tagName = route.startsWith("/auth")
        ? "Auth"
        : route.startsWith("/user-quests")
          ? "User Quests"
          : route.startsWith("/custom-routine-exercise")
            ? "Custom Routine Exercise"
            : route.startsWith("/user")
              ? "User"
              : route.startsWith("/push")
                ? "Push"
                : route.startsWith("/workout")
                  ? "Workout"
                  : route.startsWith("/exercise")
                    ? "Exercise"
                    : route.startsWith("/summary")
                      ? "Summary"
                      : route.startsWith("/faq")
                        ? "FAQ"
                        : route.startsWith("/streak")
                          ? "Streak"
                          : "Default";

      Object.values(methods as Record<string, any>).forEach(
        (operation: any) => {
          operation.tags = [tagName];
        },
      );
    });

    fs.writeFileSync(outputFile, JSON.stringify(generated, null, 2));
  })
  .catch((error) => {
    console.error("Swagger generation failed:", error);
    process.exit(1);
  });
