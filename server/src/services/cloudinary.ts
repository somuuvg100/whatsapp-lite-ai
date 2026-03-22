import { v2 as cloudinary } from "cloudinary";
import { config } from "../config/index.js";

let configured = false;

function ensureConfigured() {
  if (configured) return;
  const { cloudName, apiKey, apiSecret } = config.cloudinary;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary is not configured. Set CLOUDINARY_* in .env");
  }
  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
  configured = true;
}

export function isCloudinaryConfigured(): boolean {
  const { cloudName, apiKey, apiSecret } = config.cloudinary;
  return Boolean(cloudName && apiKey && apiSecret);
}

export async function uploadBuffer(
  buffer: Buffer,
  options: { folder?: string; resource_type?: "image" | "raw" | "auto"; public_id?: string }
): Promise<{ secure_url: string; public_id: string; resource_type: string }> {
  ensureConfigured();
  const folder = options.folder ?? "whatsapp-lite-ai";
  const resource_type = options.resource_type ?? "auto";

  const result = await new Promise<{
    secure_url: string;
    public_id: string;
    resource_type: string;
  }>((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, resource_type, public_id: options.public_id },
      (err, res) => {
        if (err || !res) return reject(err ?? new Error("Upload failed"));
        resolve({
          secure_url: res.secure_url,
          public_id: res.public_id,
          resource_type: res.resource_type,
        });
      }
    );
    uploadStream.end(buffer);
  });

  return result;
}
