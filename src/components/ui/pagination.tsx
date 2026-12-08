"use client"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

function pageItems(page: number, totalPages: number): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  const items: (number | "ellipsis")[] = [1]
  const start = Math.max(2, page - 1)
  const end = Math.min(totalPages - 1, page + 1)

  if (start > 2) items.push("ellipsis")
  for (let value = start; value <= end; value += 1) items.push(value)
  if (end < totalPages - 1) items.push("ellipsis")
  items.push(totalPages)

  return items
}

export function Pagination({
  page,
  totalPages,
  onChange,
  disabled,
  className,
}: {
  page: number
  totalPages: number
  onChange: (page: number) => void
  disabled?: boolean
  className?: string
}) {
  if (totalPages < 1) {
    return null
  }

  if (totalPages === 1) {
    return (
      <nav
        aria-label="Phân trang"
        className={cn("mt-4 flex items-center gap-2 text-xs text-ink-muted", className)}
      >
        <span className="border-line bg-surface rounded-lg border px-2.5 py-1.5 tabular-nums">
          Trang 1 / 1
        </span>
      </nav>
    )
  }

  return (
    <nav
      aria-label="Phân trang"
      className={cn("mt-4 flex flex-wrap items-center gap-1.5", className)}
    >
      <button
        type="button"
        className={buttonVariants({ variant: "outline", size: "sm" })}
        disabled={disabled || page <= 1}
        onClick={() => onChange(Math.max(1, page - 1))}
      >
        Trước
      </button>

      {pageItems(page, totalPages).map((item, index) =>
        item === "ellipsis" ? (
          <span key={`ellipsis-${index}`} className="text-ink-muted px-1 text-xs">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            aria-current={item === page ? "page" : undefined}
            className={buttonVariants({
              variant: item === page ? "default" : "outline",
              size: "sm",
            })}
            disabled={disabled}
            onClick={() => onChange(item)}
          >
            {item}
          </button>
        ),
      )}

      <button
        type="button"
        className={buttonVariants({ variant: "outline", size: "sm" })}
        disabled={disabled || page >= totalPages}
        onClick={() => onChange(Math.min(totalPages, page + 1))}
      >
        Sau
      </button>
    </nav>
  )
}
