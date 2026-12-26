export default function Loading() {
  return (
    <div className="bg-bg text-ink grid min-h-dvh place-items-center px-6" role="status">
      <div className="flex flex-col items-center gap-3">
        <span className="text-2xl font-semibold tracking-[-0.02em]">
          <img src="/kasio-logo-ngang.svg" alt="Kasio" className="h-10 w-auto" />
        </span>
        <span className="border-line bg-surface flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12.5px]">
          <span className="bg-brand size-2 animate-pulse rounded-full" aria-hidden="true" />
          Đang tải trang…
        </span>
      </div>
    </div>
  );
}
