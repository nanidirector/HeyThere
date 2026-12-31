const fs = require("node:fs/promises");
const path = require("node:path");

const { randomUUID } = require("node:crypto");

const {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} = require("@aws-sdk/client-s3");

const {
  getSignedUrl,
} = require("@aws-sdk/s3-request-presigner");

const AppError = require("../utils/AppError");

const mode = process.env.MEDIA_DRIVER || "local";

const folder = path.resolve(
  __dirname,
  "../../private-uploads"
);

const Bucket = process.env.S3_BUCKET;
const region = process.env.AWS_REGION;
const endpoint = process.env.S3_ENDPOINT || undefined;

if (!["local", "s3"].includes(mode)) {
  throw new Error("Set MEDIA_DRIVER to local or s3.");
}

if (
  process.env.NODE_ENV === "production" &&
  mode === "local"
) {
  throw new Error(
    "Use MEDIA_DRIVER=s3 for deployment."
  );
}

if (mode === "s3" && (!Bucket || !region)) {
  throw new Error(
    "Set S3_BUCKET and AWS_REGION."
  );
}

const s3 =
  mode === "s3"
    ? new S3Client({
        region,
        endpoint,
        forcePathStyle:
          process.env.S3_PATH_STYLE === "true",
        requestChecksumCalculation: "WHEN_REQUIRED",
        maxAttempts: 3,
      })
    : null;

function localPath(key) {
  if (
    !/^local\/[a-f0-9-]{36}\.[a-z0-9]+$/.test(key)
  ) {
    throw new AppError(
      "NOT_FOUND",
      "Invalid attachment."
    );
  }

  return path.join(folder, key.slice(6));
}

exports.upload = async (body, file) => {
  const key =
    (s3 ? "chat/" : "local/") +
    randomUUID() +
    "." +
    file.ext;

  const media = {
    key,
    name: file.name,
    type: file.mime,
    size: body.length,
  };

  try {
    if (s3) {
      const disposition = file.mime.startsWith(
        "application/"
      )
        ? "attachment"
        : "inline";

      await s3.send(
        new PutObjectCommand({
          Bucket,
          Key: key,
          Body: body,
          ContentType: file.mime,
          ContentDisposition:
            disposition +
            "; filename*=UTF-8''" +
            encodeURIComponent(file.name),
          CacheControl: "private, no-store",
        })
      );
    } else {
      await fs.mkdir(folder, {
        recursive: true,
      });

      await fs.writeFile(
        localPath(key),
        body,
        {
          flag: "wx",
        }
      );
    }

    return media;
  } catch (err) {
    console.error(
      "Upload failed",
      err.name,
      err.code,
      err.$metadata?.httpStatusCode
    );

    throw new AppError(
      "STORAGE",
      "Upload failed. Please retry."
    );
  }
};

exports.resolve = async media => {
  if (media.key.startsWith("local/")) {
    return {
      path: localPath(media.key),
      name: media.name,
      type: media.type,
    };
  }

  if (!s3 || !media.key.startsWith("chat/")) {
    throw new AppError(
      "NOT_FOUND",
      "Storage unavailable for this attachment."
    );
  }

  const url = await getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket,
      Key: media.key,
    }),
    {
      expiresIn: 600,
    }
  );

  return { url };
};

exports.remove = async key => {
  try {
    if (key.startsWith("local/")) {
      await fs.rm(localPath(key), {
        force: true,
      });
    } else if (
      s3 &&
      key.startsWith("chat/")
    ) {
      await s3.send(
        new DeleteObjectCommand({
          Bucket,
          Key: key,
        })
      );
    }
  } catch (err) {
    console.error(
      "Attachment cleanup failed",
      key,
      err.name
    );
  }
};