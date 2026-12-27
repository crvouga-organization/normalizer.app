import { createHmac, timingSafeEqual } from 'crypto';
import { enforceKeyPrefix, type PrefixedObjectKey } from './object-key';

export { isLoopbackHost } from './loopback-host';

/** The server and worker must share this environment's signing key. */
export function getPresignedUrlSecret(): string {
  const secret = process.env.OBJECT_STORE_PRESIGNED_URL_SECRET;
  if (!secret?.trim()) throw new Error('OBJECT_STORE_PRESIGNED_URL_SECRET is required');
  return secret;
}

function generateSignature(bucket: string, key: string, method: string, expiresAt: number): string {
  const message = `${method}:${bucket}:${key}:${expiresAt}`;
  return createHmac('sha256', getPresignedUrlSecret()).update(message).digest('hex');
}

/**
 * Build a presigned URL that points at the app server's `/api/objects/...`
 * proxy endpoint. The proxy validates the signature and then reads/writes the
 * underlying ObjectStore.
 */
export function generateServerPresignedUrl(params: {
  serverBaseUrl: string;
  bucket: string;
  key: PrefixedObjectKey;
  method: 'GET' | 'PUT';
  expiresIn: number;
  useHTTPS?: boolean | undefined;
}): string {
  const { serverBaseUrl, bucket, method, expiresIn, useHTTPS } = params;
  const key = enforceKeyPrefix(params.key);

  const expiresAt = Math.floor(Date.now() / 1000) + expiresIn;
  const signature = generateSignature(bucket, key, method, expiresAt);

  const trimmedBase = serverBaseUrl.replace(/\/$/, '');
  const baseUrl = useHTTPS ? trimmedBase.replace(/^http:/, 'https:') : trimmedBase;

  const encodedBucket = encodeURIComponent(bucket);
  const encodedKey = encodeURIComponent(key);

  return `${baseUrl}/api/objects/${encodedBucket}/${encodedKey}?expires=${expiresAt}&method=${method}&signature=${signature}`;
}

/**
 * Verify a signature attached to a server-proxied presigned URL.
 * Returns true only when the HMAC matches the expected value (constant-time
 * comparison to avoid timing attacks).
 */
export function verifyServerPresignedSignature(params: {
  bucket: string;
  key: string;
  method: string;
  expiresAt: number;
  signature: string;
}): boolean {
  const { bucket, method, expiresAt, signature } = params;
  const key = enforceKeyPrefix(params.key);

  const expected = generateSignature(bucket, key, method, expiresAt);

  if (expected.length !== signature.length) {
    return false;
  }

  try {
    return timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(signature, 'hex'));
  } catch {
    return false;
  }
}
