"use client"

import { useEffect, useState } from "react"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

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
  const [jumpPage, setJumpPage] = useState(String(page))
  const [invalidJump, setInvalidJump] = useState(false)
  const jumpDisabled = disabled || totalPages === 1

  useEffect(() => {
    setJumpPage(String(page))
    setInvalidJump(false)
  }, [page, totalPages])

  if (totalPages < 1) {
    return null
  }

  return (
    <nav
      aria-label="Phân trang"
      className={cn(
        "text-ink-muted mt-4 flex items-center gap-2 overflow-x-auto py-1 text-xs",
        className,
      )}
    >
      <button
        type="button"
        className={cn(
          buttonVariants({ variant: "outline" }),
          "h-8 shrink-0 px-3 text-[13px] font-semibold",
        )}
        disabled={disabled || page <= 1}
        onClick={() => onChange(Math.max(1, page - 1))}
      >
        Trước
      </button>
      <span className="border-line bg-surface inline-flex h-8 shrink-0 items-center rounded-lg border px-3 text-[13px] tabular-nums whitespace-nowrap">
        Trang {page} / {totalPages}
      </span>
      <button
        type="button"
        className={cn(
          buttonVariants({ variant: "outline" }),
          "h-8 shrink-0 px-3 text-[13px] font-semibold",
        )}
        disabled={disabled || page >= totalPages || totalPages === 1}
        onClick={() => onChange(Math.min(totalPages, page + 1))}
      >
        Sau
      </button>
      <form
        noValidate
        className="flex shrink-0 items-center gap-1.5 whitespace-nowrap"
        onSubmit={(event) => {
          event.preventDefault()
          if (jumpDisabled) {
            return
          }
          const next = Number(jumpPage)
          if (!Number.isInteger(next) || next < 1 || next > totalPages) {
            setInvalidJump(true)
            return
          }
          setInvalidJump(false)
          if (next !== page) {
            onChange(next)
          }
        }}
      >
        <label className="flex items-center gap-1.5">
          <span>Đến trang</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={totalPages}
            step={1}
            value={jumpPage}
            disabled={jumpDisabled}
            aria-invalid={invalidJump || undefined}
            onChange={(event) => {
              setJumpPage(event.target.value)
              if (invalidJump) {
                setInvalidJump(false)
              }
            }}
            className="border-line-strong bg-surface text-ink focus-visible:border-brand focus-visible:ring-brand/15 aria-invalid:border-danger h-8 w-20 rounded-lg border px-2.5 text-center text-sm tabular-nums outline-none transition-colors focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
        </label>
        <button
          type="submit"
          className={cn(
            buttonVariants({ variant: "outline" }),
            "border-ink-muted h-8 shrink-0 px-3 text-[13px] font-semibold",
          )}
          disabled={jumpDisabled}
        >
          Đi
        </button>
        {invalidJump ? (
          <span role="alert" className="text-danger">
            Từ 1–{totalPages}
          </span>
        ) : null}
      </form>
    </nav>
  )
}
