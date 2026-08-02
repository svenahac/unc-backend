import { Request, Response, NextFunction } from "express";

// Middleware to gate script/terminal-only endpoints behind a static admin key
export const requireAdminKey = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const adminKey = req.header("x-admin-key");
  const expectedKey = process.env.ADMIN_API_KEY;

  if (!expectedKey || adminKey !== expectedKey) {
    res.status(403).json({ error: "Admin access required" });
    return;
  }

  next();
};
