import { Router } from "express";
import { uploadMiddleware } from "../middleware/upload.middleware";
import { uploadFiles } from "../controllers/upload.controller";

export const uploadRouter = Router();
uploadRouter.post("/upload", uploadMiddleware.array("files", 100), uploadFiles);
