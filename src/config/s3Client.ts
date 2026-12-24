import { S3Client } from "@aws-sdk/client-s3";
import type { S3ClientConfig } from "@aws-sdk/client-s3";
import { EnvVars } from "./env";

export const isS3Configured = (): boolean =>
  Boolean(
    EnvVars.S3_BUCKET_NAME &&
      EnvVars.AWS_ACCESS_KEY_ID &&
      EnvVars.AWS_SECRET_ACCESS_KEY &&
      EnvVars.R2_PUBLIC_URL,
  );

let s3Instance: S3Client | null = null;

export const getS3Client = (): S3Client => {
  if (!s3Instance) {
    const s3Config: S3ClientConfig = {
      region: EnvVars.AWS_REGION || "auto",
      credentials: {
        accessKeyId: EnvVars.AWS_ACCESS_KEY_ID,
        secretAccessKey: EnvVars.AWS_SECRET_ACCESS_KEY,
      },
      forcePathStyle: EnvVars.FORCE_PATH_STYLE === "true",
    };

    if (EnvVars.S3_ENDPOINT) {
      s3Config.endpoint = EnvVars.S3_ENDPOINT;
    }

    s3Instance = new S3Client(s3Config);
  }

  return s3Instance;
};
