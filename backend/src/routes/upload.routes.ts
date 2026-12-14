import { Router } from "express";
import { checkUploadSpace, uploadMiddleware } from "../middleware/upload.middleware";
import { uploadFiles } from "../controllers/upload.controller";

export const uploadRouter = Router();
uploadRouter.post("/upload", checkUploadSpace, uploadMiddleware.array("files", 100), uploadFiles);
