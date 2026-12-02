import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import crypto from 'crypto';

const mockUploads = new Map();
let s3Client = null;

function isMockMode() {
  return process.env.USE_MOCK_MODE !== 'false' || !process.env.S3_BUCKET;
}

function getS3Client() {
  if (!s3Client) {
    s3Client = new S3Client({ region: process.env.AWS_REGION || 'ap-south-1' });
  }
  return s3Client;
}

export async function createPresignedUpload({ filename, contentType }) {
  const safeName = (filename || 'evidence.jpg').replace(/[^a-zA-Z0-9._-]/g, '_');
  const key = `incidents/${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${safeName}`;

  if (isMockMode()) {
    return {
      mode: 'mock',
      key,
      uploadUrl: `/api/uploads/mock/${encodeURIComponent(key)}`,
      fileUrl: `/api/uploads/mock/${encodeURIComponent(key)}`,
      method: 'PUT',
    };
  }

  const bucket = process.env.S3_BUCKET;
  const region = process.env.AWS_REGION || 'ap-south-1';
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType || 'image/jpeg',
  });

  const uploadUrl = await getSignedUrl(getS3Client(), command, { expiresIn: 300 });
  const fileUrl = `https://${bucket}.s3.${region}.amazonaws.com/${key}`;

  return {
    mode: 'aws-s3',
    key,
    uploadUrl,
    fileUrl,
    method: 'PUT',
  };
}

export function saveMockUpload(key, buffer, contentType) {
  mockUploads.set(key, {
    buffer,
    contentType: contentType || 'image/jpeg',
    uploadedAt: new Date().toISOString(),
  });
}

export function getMockUpload(key) {
  return mockUploads.get(key) || null;
}
