import { v2 as cloudinary } from "cloudinary";
import { NextResponse } from "next/server";
import { requireAdminSession, UnauthorizedError } from "@/lib/auth";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

function detectImageMimeType(buffer: Buffer): string | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return "image/png";
  }

  if (buffer.length >= 6) {
    const header = buffer.subarray(0, 6).toString("ascii");
    if (header === "GIF87a" || header === "GIF89a") {
      return "image/gif";
    }
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }

  if (buffer.length >= 12 && buffer.subarray(4, 8).toString("ascii") === "ftyp") {
    const brands = buffer.subarray(8, Math.min(buffer.length, 32)).toString("ascii");
    if (brands.includes("avif") || brands.includes("avis")) {
      return "image/avif";
    }
  }

  return null;
}

function getCloudinaryConfig(): {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
} | null {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() ?? "";
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim() ?? "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() ?? "";

  if (!cloudName || !apiKey || !apiSecret) {
    return null;
  }

  return { cloudName, apiKey, apiSecret };
}

function uploadBufferToCloudinary(
  buffer: Buffer,
  mimeType: string,
  config: { cloudName: string; apiKey: string; apiSecret: string },
): Promise<{ url: string; publicId: string }> {
  cloudinary.config({
    cloud_name: config.cloudName,
    api_key: config.apiKey,
    api_secret: config.apiSecret,
    secure: true,
  });

  const uploadOptions: Record<string, unknown> = {
    folder: "lark/projects",
    resource_type: "image",
    allowed_formats: ["jpg", "jpeg", "png", "webp", "gif", "avif"],
  };

  // Preserve animated GIFs untouched while bounding oversized static uploads
  if (mimeType !== "image/gif") {
    uploadOptions.transformation = [{ width: 2000, crop: "limit" }];
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error || !result?.secure_url) {
          reject(error ?? new Error("Upload did not return an image URL."));
          return;
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      },
    );

    stream.end(buffer);
  });
}

export async function POST(request: Request) {
  try {
    await requireAdminSession();

    const config = getCloudinaryConfig();
    if (!config) {
      return NextResponse.json(
        {
          error:
            "Cloudinary is not configured. You can paste an image URL instead.",
        },
        { status: 503 },
      );
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Expected multipart form data." },
        { status: 400 },
      );
    }

    const fileEntry = formData.get("file");
    if (!(fileEntry instanceof File)) {
      return NextResponse.json(
        { error: "Please choose an image file to upload." },
        { status: 400 },
      );
    }

    if (!ALLOWED_MIME_TYPES.has(fileEntry.type)) {
      return NextResponse.json(
        {
          error:
            "Unsupported image format. Use JPEG, PNG, WebP, GIF, or AVIF.",
        },
        { status: 400 },
      );
    }

    if (fileEntry.size <= 0 || fileEntry.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: "Image must be between 1 byte and 5 MB." },
        { status: 400 },
      );
    }

    const arrayBuffer = await fileEntry.arrayBuffer();
    const fileBuffer = Buffer.from(arrayBuffer);
    const detectedMimeType = detectImageMimeType(fileBuffer);
    if (!detectedMimeType || detectedMimeType !== fileEntry.type) {
      return NextResponse.json(
        {
          error:
            "File contents do not match an allowed image format (JPEG, PNG, WebP, GIF, or AVIF).",
        },
        { status: 400 },
      );
    }

    const uploaded = await uploadBufferToCloudinary(
      fileBuffer,
      detectedMimeType,
      config,
    );

    return NextResponse.json(uploaded, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("Failed to upload project image:", error);
    return NextResponse.json(
      { error: "Image upload failed. Please try again or paste a URL." },
      { status: 500 },
    );
  }
}
