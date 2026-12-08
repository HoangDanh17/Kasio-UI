import { buttonVariants } from '@/components/ui/button';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto mt-[10vh] max-w-[48ch] px-5">
      <p className="mb-1.5 text-xl font-semibold">Không tìm thấy trang</p>
      <p className="text-ink-muted mb-4">Đường dẫn không tồn tại hoặc đã bị thay đổi.</p>
      <Link className={buttonVariants({ variant: 'outline', className: 'h-10 px-4 text-[13.5px] font-semibold' })} href="/">
        Về trang chính
      </Link>
    </div>
  );
}
