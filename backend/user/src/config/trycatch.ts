import type { NextFunction, Request, Response, RequestHandler } from "express";

const TryCatch = (handler: RequestHandler): RequestHandler => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await handler(req, res, next);
    } catch (err: unknown) {
      res.status(500).json({ message: (err as Error).message });
    }
  };
};

export default TryCatch;
