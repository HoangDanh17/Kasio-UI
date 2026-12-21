'use client';

import { Button, Input, PlusIcon } from '@/components/ui';

export type AmenityDraft = { name: string; quantity: string };

const COMMON_AMENITIES = [
  'Máy lạnh',
  'Máy giặt',
  'Bếp',
  'Tủ lạnh',
  'Nóng lạnh',
  'Wifi',
  'Tủ quần áo',
  'Giường',
];

export function AmenityEditor({
  value,
  onChange,
}: {
  value: AmenityDraft[];
  onChange: (value: AmenityDraft[]) => void;
}) {
  function update(index: number, patch: Partial<AmenityDraft>) {
    onChange(value.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)));
  }

  function remove(index: number) {
    onChange(value.filter((_, itemIndex) => itemIndex !== index));
  }

  function add(name = '', quantity = '1') {
    onChange([...value, { name, quantity }]);
  }

  return (
    <div className="flex flex-col gap-2">
      {value.length === 0 ? (
        <p className="text-ink-muted text-xs">
          Chưa khai báo vật dụng. Thêm máy giặt, máy lạnh, bếp… kèm số lượng.
        </p>
      ) : null}

      {value.map((item, index) => (
        <div key={index} className="flex items-center gap-2">
          <Input
            value={item.name}
            onChange={(event) => update(index, { name: event.target.value })}
            placeholder="Tên vật dụng"
            aria-label={`Tên vật dụng ${index + 1}`}
            className="min-w-0 flex-1"
          />
          <Input
            type="number"
            min="1"
            max="999"
            value={item.quantity}
            onChange={(event) => update(index, { quantity: event.target.value })}
            placeholder="SL"
            aria-label={`Số lượng vật dụng ${index + 1}`}
            className="w-24 shrink-0"
          />
          <button
            type="button"
            className="text-danger shrink-0 cursor-pointer border-0 bg-transparent px-1 text-xs underline underline-offset-[3px]"
            onClick={() => remove(index)}
          >
            Xóa
          </button>
        </div>
      ))}

      <div className="mt-1 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          icon={<PlusIcon />}
          onClick={() => add()}
        >
          Thêm vật dụng
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {COMMON_AMENITIES.filter(
          (name) => !value.some((item) => item.name.trim().toLowerCase() === name.toLowerCase()),
        ).map((name) => (
          <button
            key={name}
            type="button"
            className="border-line text-ink-muted hover:border-brand hover:text-ink cursor-pointer rounded-full border bg-transparent px-2.5 py-1 text-xs"
            onClick={() => add(name)}
          >
            + {name}
          </button>
        ))}
      </div>
    </div>
  );
}
