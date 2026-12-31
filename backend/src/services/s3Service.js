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

const region = process.env.AWS_REGION;
const Bucket = process.env.S3_BUCKET;

const s3 = new S3Client({ region });

exports.upload = async (body, file) => {
  const key = "chat/" + randomUUID() + "." + file.ext;

  const mode = file.mime.startsWith("application/")
    ? "attachment"
    : "inline";

  try {
    if (!Bucket || !region) {
      throw new Error("S3 configuration missing");
    }

    await s3.send(
      new PutObjectCommand({
        Bucket,
        Key: key,
        Body: body,
        ContentType: file.mime,
        ContentDisposition:
          mode +
          "; filename*=UTF-8''" +
          encodeURIComponent(file.name),
        CacheControl: "private, no-store",
      })
    );
  } catch (err) {
    console.error(
      "S3 upload failed",
      err.name,
      err.$metadata?.httpStatusCode
    );

    throw new AppError(
      "STORAGE",
      "Could not upload the file."
    );
  }

  const url =
    "https://" +
    Bucket +
    ".s3." +
    region +
    ".amazonaws.com/" +
    key;

  return {
    key,
    url,
    name: file.name,
    type: file.mime,
    size: body.length,
  };
};

exports.sign = key => {
  return getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket,
      Key: key,
    }),
    {
      expiresIn: 600,
    }
  );
};

exports.remove = async key => {
  try {
    await s3.send(
      new DeleteObjectCommand({
        Bucket,
        Key: key,
      })
    );
  } catch (err) {
    console.error("S3 cleanup failed", key, err.name);
  }
};