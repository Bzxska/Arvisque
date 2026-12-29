import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from './firebase';
import {
  compressImageFile,
  compressImageToBlob,
  dataUrlToBlob,
} from '../utils/imageProcessing';

export type StorageFolder = 'products' | 'past-works' | 'branding' | 'progress';

export interface UploadedImageResult {
  url: string;
  storedIn: 'storage' | 'inline';
  warning?: string;
}

const STORAGE_UPLOAD_TIMEOUT_MS = 8500;

function withTimeout<T>(promise: Promise<T>, ms: number, timeoutMessage: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(timeoutMessage)), ms);
    promise
      .then((val) => {
        window.clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        window.clearTimeout(timer);
        reject(err);
      });
  });
}

/**
 * Compresses and uploads an image (File or data: URL) to Firebase Storage,
 * returning a compact HTTPS download URL. If Storage permissions or bucket CORS
 * are unavailable, cleanly falls back to a Firestore-safe compressed data URL.
 */
export async function uploadImageAsset(
  input: File | string,
  folder: StorageFolder,
  maxDimension = 1280
): Promise<UploadedImageResult> {
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed.startsWith('data:')) {
      return { url: trimmed, storedIn: 'storage' };
    }
    const parsed = dataUrlToBlob(trimmed);
    if (!parsed) {
      return { url: trimmed, storedIn: 'inline' };
    }
    const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${parsed.ext}`;
    try {
      const storageRef = ref(storage, path);
      await withTimeout(
        uploadBytes(storageRef, parsed.blob, {
          contentType: parsed.contentType,
          cacheControl: 'public,max-age=31536000',
        }),
        STORAGE_UPLOAD_TIMEOUT_MS,
        'Firebase Storage холболт удааширлаа.'
      );
      const url = await withTimeout(
        getDownloadURL(storageRef),
        5000,
        'Зургийн холбоос авахад хугацаа хэтэрлээ.'
      );
      return { url, storedIn: 'storage' };
    } catch {
      return {
        url: trimmed,
        storedIn: 'inline',
        warning: 'Storage эрх идэвхжээгүй тул шахсан зураг хэлбэрээр хадгаллаа.',
      };
    }
  }

  const prepared = await compressImageToBlob(input, maxDimension, 0.86);
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${prepared.ext}`;

  try {
    const storageRef = ref(storage, path);
    await withTimeout(
      uploadBytes(storageRef, prepared.blob, {
        contentType: prepared.contentType,
        cacheControl: 'public,max-age=31536000',
      }),
      STORAGE_UPLOAD_TIMEOUT_MS,
      'Firebase Storage холболт удааширлаа.'
    );
    const url = await withTimeout(
      getDownloadURL(storageRef),
      5000,
      'Зургийн холбоос авахад хугацаа хэтэрлээ.'
    );
    return { url, storedIn: 'storage' };
  } catch {
    const inlineFallback = await compressImageFile(input, Math.min(960, maxDimension), 0.82);
    return {
      url: inlineFallback,
      storedIn: 'inline',
      warning: 'Firebase Storage зөвшөөрөлгүй тул шахсан хэлбэрээр орууллаа.',
    };
  }
}
