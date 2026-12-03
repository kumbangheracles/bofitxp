import { NextFunction, Request, Response } from "express";
import { getUserData, IUserToken } from "../utils/jwt";
import prisma from "../utils/prisma";

export interface IReqUser extends Request {
  user?: IUserToken;
}
export default async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authorization = req.headers?.authorization;

    if (!authorization) {
      return res.status(403).json({ message: "unauthorized", data: null });
    }

    const [prefix, token] = authorization.split(" ");

    if (!(prefix === "Bearer" && token)) {
      return res.status(403).json({ message: "unauthorized", data: null });
    }

    const user = getUserData(token);
    console.log("AUTH user:", user?.id, "sessionId:", user?.sessionId);

    if (!user || !user.sessionId) {
      return res.status(401).json({ message: "Invalid token", data: null });
    }

    const session = await prisma.userSession.findFirst({
      where: {
        id: user.sessionId,
        userId: user.id,
        isRevoked: false,
        expiresAt: { gt: new Date() },
      },
    });
    console.log("AUTH session:", session);

    if (!session) {
      return res.status(401).json({
        message: "Session expired or revoked",
        data: null,
      });
    }

    (req as IReqUser).user = user;
    next();
  } catch (error) {
    console.error("AUTH error:", error); // jangan telan error diam-diam
    return res.status(401).json({ message: "Unauthorized", data: null });
  }
};
