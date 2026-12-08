import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { JwtPayload } from "jsonwebtoken";

interface IUser extends Document {
  _id: string;
  name: string;
  email: string;
}

export interface authRequest extends Request {
  user?: IUser | null;
}

export const isAuth = async (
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
