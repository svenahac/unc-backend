import { Request, Response, NextFunction } from "express";

// Whether a request carries a valid admin key, for routes that let admins
// bypass an ownership check rather than gating the whole route.
export const isAdminRequest = (req: Request): boolean => {
  const adminKey = req.header("x-admin-key");
  const expectedKey = process.env.ADMIN_API_KEY;

  return Boolean(expectedKey) && adminKey === expectedKey;
};

// Middleware to gate script/terminal-only endpoints behind a static admin key
export const requireAdminKey = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!isAdminRequest(req)) {
    res.status(403).json({ error: "Admin access required" });
    return;
  }

  next();
};
