import express, { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { requireAdminKey, isAdminRequest } from "../middleware/adminAuth";

const prisma = new PrismaClient();
const userRouter = express.Router();

// Route to get all classes
userRouter.get("/", requireAdminKey, async (req: Request, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      include: {
        annotations: true,
      },
    });
    const safeUsers = users.map(({ password, ...user }) => user);
    res.status(200).json(safeUsers);
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});

userRouter.get("/:id", requireAdminKey, async (req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        annotations: true,
      },
    });
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    const { password, ...safeUser } = user;
    res.status(200).json(safeUser);
  } catch (error) {
    res.status(500).json({ error: "Failed to retrieve user." });
  }
});

userRouter.put("/:id", async (req: Request, res: Response) => {
  const { id } = req.params;
  const requestingUser = (req as any).user;

  if (!isAdminRequest(req) && requestingUser?.userId !== id) {
    res.status(403).json({ error: "You can only update your own data." });
    return;
  }

  const {
    accuracy_label,
    accuracy_interval,
    overreliance_label,
    overreliance_interval,
    agreement_label,
    agreement_interval,
    labelTimeAvg,
    engagementScore,
    interfaceSuggestion,
  } = req.body;

  try {
    const updatedUser = await prisma.user.update({
      where: { id },
      data: {
        ...(accuracy_label !== undefined && { accuracy_label }),
        ...(accuracy_interval !== undefined && { accuracy_interval }),
        ...(overreliance_label !== undefined && { overreliance_label }),
        ...(overreliance_interval !== undefined && { overreliance_interval }),
        ...(agreement_label !== undefined && { agreement_label }),
        ...(agreement_interval !== undefined && { agreement_interval }),
        ...(labelTimeAvg !== undefined && { labelTimeAvg }),
        ...(engagementScore !== undefined && { engagementScore }),
        ...(interfaceSuggestion !== undefined && { interfaceSuggestion }),
      },
    });

    const { password, ...safeUser } = updatedUser;
    res.status(200).json(safeUser);
  } catch (error) {
    console.error("Error updating user:", error);
    res.status(500).json({ error: "Failed to update user." });
  }
});

export { userRouter };
