'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { ImagePlusIcon, LoaderCircleIcon, Trash2Icon } from 'lucide-react';
import { api, assetUrl, messageOf } from '@/api/client';
import type { UploadedFile } from '@/api/types';
import { Button, ErrorNote } from '@/components/ui';
import { cn } from '@/lib/utils';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

async function compressImage(file: File): Promise<File> {
  if (file.size <= 2 * 1024 * 1024 || file.type === 'image/gif') return file;

  try {
    const bitmap = await createImageBitmap(file);
    const maxSide = 1920;
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outputType, 0.85),
    );
    if (!blob || blob.size >= file.size) return file;
    const extension = outputType === 'image/png' ? '.png' : '.jpg';
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + extension, { type: outputType });
  } catch {
    return file;
  }
}

export async function uploadImage(file: File, uploadUrl = '/api/files'): Promise<string> {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Ảnh phải nhỏ hơn 10 MB.');
  }
  const compressed = await compressImage(file);
  const body = new FormData();
  body.append('file', compressed);
  const uploaded = await api<UploadedFile>(uploadUrl, { method: 'POST', body });
  return uploaded.url;
}

function isImage(file: File) {
  return file.type.startsWith('image/');
}

export function ImageUploadField({
  value,
  onChange,
  max = 8,
  disabled,
  uploadUrl = '/api/files',
  emptyHint = 'Chưa có ảnh. Chụp hiện trạng phòng/vật dụng để đối chiếu khi trả phòng.',
}: {
  value: string[];
  onChange: (value: string[]) => void;
  max?: number;
  disabled?: boolean;
  uploadUrl?: string;
  emptyHint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).filter(isImage);
    event.target.value = '';

    if (files.length === 0) {
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const remaining = Math.max(0, max - value.length);
      const uploaded: string[] = [];

      for (const file of files.slice(0, remaining)) {
        uploaded.push(await uploadImage(file, uploadUrl));
      }

      onChange([...value, ...uploaded]);
    } catch (uploadError) {
      setError(uploadError);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      {error ? <ErrorNote message={messageOf(error)} /> : null}

      {value.length > 0 ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {value.map((image, index) => (
            <div
              key={`${image}-${index}`}
              className="group border-line bg-surface-alt relative aspect-[4/3] overflow-hidden rounded-xl border"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={assetUrl(image)}
                alt={`Ảnh hiện trạng ${index + 1}`}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                aria-label={`Xóa ảnh ${index + 1}`}
                className="bg-ink/70 text-white absolute top-1.5 right-1.5 grid size-9 cursor-pointer place-items-center rounded-full opacity-0 transition-opacity group-hover:opacity-100 pointer-coarse:opacity-100 focus-visible:opacity-100 sm:size-8"
                onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))}
              >
                <Trash2Icon className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-ink-muted text-xs">
          {emptyHint}
        </p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(event) => void handleFiles(event)}
      />

      <div>
        <Button
          type="button"
          variant="ghost"
          disabled={disabled || uploading || value.length >= max}
          icon={
            uploading ? (
              <LoaderCircleIcon className="size-4 animate-spin" />
            ) : (
              <ImagePlusIcon className="size-4" />
            )
          }
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? 'Đang tải ảnh…' : `Thêm ảnh (${value.length}/${max})`}
        </Button>
      </div>
    </div>
  );
}

export function SingleImageUpload({
  value,
  onChange,
  label = 'Ảnh minh chứng',
  disabled,
  uploadUrl = '/api/files',
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  disabled?: boolean;
  uploadUrl?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file || !isImage(file)) {
      return;
    }

    setUploading(true);
    setError(null);

    try {
      onChange(await uploadImage(file, uploadUrl));
    } catch (uploadError) {
      setError(uploadError);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {error ? <ErrorNote message={messageOf(error)} /> : null}
      {value ? (
        <div className="group border-line bg-surface-alt relative overflow-hidden rounded-xl border">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={assetUrl(value)} alt={label} className="max-h-64 w-full object-contain" />
          <button
            type="button"
            aria-label={`Xóa ${label}`}
            className="bg-ink/70 absolute top-2 right-2 grid size-9 cursor-pointer place-items-center rounded-full text-white sm:size-8"
            onClick={() => onChange('')}
          >
            <Trash2Icon className="size-4" />
          </button>
        </div>
      ) : null}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => void handleFile(event)}
      />
      <div>
        <Button
          type="button"
          variant="ghost"
          disabled={disabled || uploading}
          icon={
            uploading ? (
              <LoaderCircleIcon className="size-4 animate-spin" />
            ) : (
              <ImagePlusIcon className="size-4" />
            )
          }
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? 'Đang tải ảnh…' : value ? 'Chọn ảnh khác' : label}
        </Button>
      </div>
    </div>
  );
}
