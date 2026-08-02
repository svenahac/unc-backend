import express, { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import path from "path";
import fs from "fs";
import axios from "axios";

const prisma = new PrismaClient();
const sectionRouter = express.Router();
const rootDir = path.join(__dirname, "../../audio");

// Environment variables
const AI_API_URL = process.env.AI_API_URL || "http://88.200.63.213:8000"; // TODO: remove this

// Serve a random audio file directly
sectionRouter.get("/", async (req: Request, res: Response) => {
  try {
    // Get the userId from query parameters
    const { userId, username } = req.query;

    if (!userId || typeof userId !== "string") {
      res.status(400).json({ error: "User ID is required" });
      return;
    }

    // Find files that:
    // 1. Have less than 3 total annotations
    // 2. Haven't been annotated by this user
    const eligibleFiles = await prisma.audioFile.findMany({
      where: {
        annotated: { lt: 3 },
        annotations: {
          none: {
            annotatedBy: userId,
          },
        },
      },
    });

    const count = eligibleFiles.length;

    if (count === 0) {
      res.status(404).json({
        error:
          "No eligible audio files found. You may have already annotated all available files.",
      });
      return;
    }

    // Choose a random file from eligible files
    const randomIndex = Math.floor(Math.random() * count);
    const randomAudioFile = eligibleFiles[randomIndex];

    if (!randomAudioFile || !randomAudioFile.filePath) {
      res.status(404).json({ error: "Audio file not found" });
      return;
    }

    // Make GET request to AI service
    let aiResponse = {
      aiClasses: [],
      aiRegions: [],
      interface: 0
    };


    // Remove .wav extension from filePath for AI service
    const recordingId = randomAudioFile.filePath.replace(/\.wav$/i, "");

    try {
      const response = await axios.get(`${AI_API_URL}/get-audio-classes`, {
        params: {
          user_id: username,
          recording_id: recordingId
        }
      });
      if (response.data && typeof response.data === 'object') {
        aiResponse = response.data;
      }
    } catch (error) {
      console.error("Error getting AI predictions:", error);
      // aiResponse remains as the default value
    }

    // Construct the full path to the file
    const filePath = path.join(rootDir, randomAudioFile.filePath);

    // Check if the file exists
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: "Audio file not found on server" });
      return;
    }

    // Include metadata in headers
    res.setHeader("X-Audio-Id", randomAudioFile.id.toString());
    res.setHeader("X-Audio-FilePath", path.basename(randomAudioFile.filePath));
    res.setHeader("X-Audio-Annotated", randomAudioFile.annotated.toString());
    res.setHeader("X-AI-Classes", JSON.stringify(aiResponse.aiClasses ?? []));
    res.setHeader("X-AI-Regions", JSON.stringify(aiResponse.aiRegions ?? []));
    res.setHeader("X-AI-Interface", (typeof aiResponse.interface === 'number' ? aiResponse.interface : 0).toString());

    // Set appropriate headers for WAV files
    res.setHeader("Content-Type", "audio/wav");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=${path.basename(filePath)}`
    );

    // Stream the file to the response
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  } catch (error) {
    console.error("Error serving random audio file:", error);
    res.status(500).json({ error: "Failed to serve random audio file." });
  }
});

export { sectionRouter };
