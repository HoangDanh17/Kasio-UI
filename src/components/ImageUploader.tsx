'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { ImagePlusIcon, LoaderCircleIcon, Trash2Icon } from 'lucide-react';
import { api, assetUrl, messageOf } from '@/api/client';
import type { UploadedFile } from '@/api/types';
import { Button, ErrorNote } from '@/components/ui';
import { cn } from '@/lib/utils';

export async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.append('file', file);
  const uploaded = await api<UploadedFile>('/api/files', { method: 'POST', body });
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
}: {
  value: string[];
  onChange: (value: string[]) => void;
  max?: number;
  disabled?: boolean;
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
        uploaded.push(await uploadImage(file));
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
                className="bg-ink/70 text-white absolute top-1.5 right-1.5 grid size-7 cursor-pointer place-items-center rounded-full opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))}
              >
                <Trash2Icon className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-ink-muted text-xs">
          Chưa có ảnh. Chụp hiện trạng phòng/vật dụng để đối chiếu khi trả phòng.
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
}: {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  disabled?: boolean;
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
      onChange(await uploadImage(file));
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
            className="bg-ink/70 absolute top-2 right-2 grid size-8 cursor-pointer place-items-center rounded-full text-white"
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
