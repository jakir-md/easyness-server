import { PutObjectCommand } from "@aws-sdk/client-s3";
import crypto from "crypto";
import httpStatus from "http-status";
import path from "path";
import sharp from "sharp";
import { EnvVars } from "../../../config/env";
import { getS3Client, isS3Configured } from "../../../config/s3Client";
import ApiError from "../../errors/ApiError";

export async function uploadFile(
  buffer: Buffer,
  originalFilename: string,
  folder: string,
  entityId: string,
  mimetype: string,
) {
  if (!isS3Configured()) {
    throw new ApiError(
      httpStatus.SERVICE_UNAVAILABLE,
      "Cloudflare R2 / S3 storage is not configured in server .env yet. You can paste a direct image URL instead.",
    );
  }

  let processedBuffer = buffer;
  let contentType = mimetype;
  const ext = path.extname(originalFilename).toLowerCase();
  const isImage =
    mimetype.startsWith("image/") &&
    mimetype !== "image/svg+xml" &&
    mimetype !== "image/gif";

  let fileExtension = ext || ".jpg";

  if (isImage) {
    try {
      processedBuffer = await sharp(buffer)
        .rotate()
        .resize({
          width: 1600,
          height: 1600,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 85 })
        .toBuffer();
      fileExtension = ".webp";
      contentType = "image/webp";
    } catch {
      fileExtension = ext || ".jpg";
    }
  }

  const baseName =
    path
      .parse(originalFilename)
      .name.toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "asset";

  const uniqueId = crypto.randomBytes(6).toString("hex");
  const key = `easyness/${folder}/${entityId}/${baseName}-${uniqueId}${fileExtension}`;

  const s3 = getS3Client();
  await s3.send(
    new PutObjectCommand({
      Bucket: EnvVars.S3_BUCKET_NAME,
      Key: key,
      Body: processedBuffer,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );

  const publicUrl = `${EnvVars.R2_PUBLIC_URL.replace(/\/$/, "")}/${key}`;
  return { key, publicUrl };
}
