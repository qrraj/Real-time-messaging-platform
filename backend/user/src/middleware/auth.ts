import type { Request, Response, NextFunction } from "express";
import type { IUser } from "../model/User.js";
import jwt from "jsonwebtoken";
import type { JwtPayload } from "jsonwebtoken";

export interface authRequest extends Request {
  user?: IUser | null;
}

export const auth = async (
  req: authRequest,
  res: Response,
  next: NextFunction,
): Promise<void | Response> => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(400).json({ message: "Please Login" });
    }
    const token = authHeader.split(" ")[1];

    const decodedValue = jwt.verify(
      token as string,
      process.env.JWT_SECRET as string,
    ) as JwtPayload;

    if (!decodedValue || !decodedValue.user) {
      return res.status(400).json({ message: "Invalid token" });
    }
    req.user = decodedValue.user;
    next();
  } catch (err) {
    return res.status(500).json({ message: "internal server error" });
  }
};
