import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import { authRouter, authMiddleware } from "./routes/auth";
import { annotationRouter } from "./routes/annotation";
import { audioRouter } from "./routes/audio";
import { clipRouter } from "./routes/clip";
import { sectionRouter } from "./routes/section";
import { classRouter } from "./routes/classes";
import { userRouter } from "./routes/user";

dotenv.config();

const app = express();

app.use(
  cors({
    origin: "*", // Or specify your frontend URL for security
    exposedHeaders: ["X-Audio-Id", "X-Audio-Filepath", "X-Audio-Annotated", "X-AI-Classes", "X-AI-Regions", "X-AI-Interface"], // Allow frontend to access these headers
  })
);

app.use(express.json());

// Routes with Prefixes
app.use("/auth", authRouter);
app.use("/annotation", authMiddleware, annotationRouter);
app.use("/audio", audioRouter);
app.use("/clip", clipRouter);
app.use("/section", authMiddleware, sectionRouter);
app.use("/classes", authMiddleware, classRouter);
app.use("/users", authMiddleware, userRouter);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;
