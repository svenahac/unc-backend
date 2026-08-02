import express, { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { requireAdminKey, isAdminRequest } from "../middleware/adminAuth";

const prisma = new PrismaClient();
const annotationRouter = express.Router();

// Route to add a new annotation
annotationRouter.post(
  "/",
  async (req: Request, res: Response) => {
    try {
      const { 
        audioFileId, 
        annotatedBy, 
        annotations,
        aiAnnotations,
        aiClasses,
        interfaceVersion,
        labelingTime,
        mousePath,
        hoverDurations,
        aiHoverCount,
        clickDelays,
        labelAgreement,
        intervalAgreement,
        labelAccuracy,
        intervalAccuracy,
        engagment,
        flag
      } = req.body;

      // Validate required fields
      if (!audioFileId || !annotatedBy || !annotations) {
        res.status(400).json({
          error:
            "Missing required fields. Please provide audioFileId, annotatedBy, and annotations.",
        });
        return;
      }

      // Validate that the audioFile exists
      const audioFile = await prisma.audioFile.findUnique({
        where: { id: audioFileId },
      });

      if (!audioFile) {
        res.status(404).json({ error: "Audio file not found" });
        return;
      }

      // Validate that the user exists
      const user = await prisma.user.findUnique({
        where: { id: annotatedBy },
      });

      if (!user) {
        res.status(404).json({ error: "User not found" });
        return;
      }

      // Create the annotation
      const newAnnotation = await prisma.annotation.create({
        data: {
          audioFileId,
          annotatedBy,
          annotations,
          aiAnnotations: aiAnnotations || {},
          aiClasses: aiClasses || {},
          interfaceVersion: interfaceVersion || 0,
          labelingTime: labelingTime || 0,
          mousePath: mousePath || [],
          hoverDurations: hoverDurations || {},
          aiHoverCount: aiHoverCount || 0,
          clickDelays: clickDelays || [],
          labelAgreement: labelAgreement || 0,
          intervalAgreement: intervalAgreement || 0,
          labelAccuracy: labelAccuracy || 0,
          intervalAccuracy: intervalAccuracy || 0,
          engagment: engagment || 0,
          flag: flag || 0
        },
      });

      // Update the audio file to mark it as annotated
      await prisma.audioFile.update({
        where: { id: audioFileId },
        data: {
          annotated: {
            increment: 1,
          },
        },
      });

      res.status(201).json(newAnnotation);
    } catch (error) {
      console.error("Error creating annotation:", error);
      res.status(500).json({ error: "Failed to create annotation." });
    }
  }
);

// Route to get all annotations where audioFile.annotated is true
annotationRouter.get("/all", requireAdminKey, async (req: Request, res: Response) => {
  try {
    const annotations = await prisma.annotation.findMany({
      where: {
        audioFile: {
          annotated: { gt: 0 },
        },
      },
      include: {
        audioFile: true,
        user: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });

    res.status(200).json(annotations);
  } catch (error) {
    console.error("Error fetching annotations:", error);
    res.status(500).json({ error: "Failed to fetch annotations." });
  }
});

// Route to get all annotations for a specific audio file
annotationRouter.get("/:id", requireAdminKey, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Validate that the audioFile exists
    const annotation = await prisma.annotation.findUnique({
      where: { id: id },
    });

    if (!annotation) {
      res.status(404).json({ error: "Audio file not found" });
      return;
    }

    res.status(200).json(annotation);
  } catch (error) {
    console.error("Error fetching annotations for audio file:", error);
    res
      .status(500)
      .json({ error: "Failed to fetch annotations for audio file." });
  }
});

annotationRouter.put("/:id", async (req: Request, res: Response) => {
  const { id } = req.params;
  const {
    audioFileId,
    annotatedBy,
    annotations,
    aiAnnotations,
    aiClasses,
    interfaceVersion,
    labelingTime,
    mousePath,
    hoverDurations,
    aiHoverCount,
    clickDelays,
    labelAgreement,
    intervalAgreement,
    labelAccuracy,
    intervalAccuracy,
    engagment,
    flag
  } = req.body;

  try {
    const existingAnnotation = await prisma.annotation.findUnique({
      where: { id },
    });

    if (!existingAnnotation) {
      res.status(404).json({ error: "Annotation not found" });
      return;
    }

    const requestingUser = (req as any).user;

    if (
      !isAdminRequest(req) &&
      requestingUser?.userId !== existingAnnotation.annotatedBy
    ) {
      res.status(403).json({ error: "You can only update your own annotations." });
      return;
    }

    const updatedAnnotation = await prisma.annotation.update({
      where: { id },
      data: {
        ...(audioFileId !== undefined && { audioFileId }),
        ...(annotatedBy !== undefined && { annotatedBy }),
        ...(annotations !== undefined && { annotations }),
        ...(aiAnnotations !== undefined && { aiAnnotations }),
        ...(aiClasses !== undefined && { aiClasses }),
        ...(interfaceVersion !== undefined && { interfaceVersion }),
        ...(labelingTime !== undefined && { labelingTime }),
        ...(mousePath !== undefined && { mousePath }),
        ...(hoverDurations !== undefined && { hoverDurations }),
        ...(aiHoverCount !== undefined && { aiHoverCount }),
        ...(clickDelays !== undefined && { clickDelays }),
        ...(labelAgreement !== undefined && { labelAgreement }),
        ...(intervalAgreement !== undefined && { intervalAgreement }),
        ...(labelAccuracy !== undefined && { labelAccuracy }),
        ...(intervalAccuracy !== undefined && { intervalAccuracy }),
        ...(engagment !== undefined && { engagment }),
        ...(flag !== undefined && { flag }),
      },
    });

    res.status(200).json(updatedAnnotation);
  } catch (error) {
    console.error("Error updating annotation:", error);
    res.status(500).json({ error: "Failed to update annotation." });
  }
});

export { annotationRouter };
