'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  ClipboardList,
  DoorOpen,
  FileSignature,
  ReceiptText,
  Wrench,
} from 'lucide-react';
import { api, assetUrl } from '@/api/client';
import type { MarketplaceListingSummary, PagedResponse } from '@/api/types';
import { homePathFor, useAuth } from '@/auth/AuthProvider';
import { formatMoney } from '@/lib/format';

const STEPS = [
  {
    title: 'Bàn giao nhà trọ trong một lần nhập',
    body: 'Admin tạo nhà trọ, cơ sở và tài khoản chủ trọ trong cùng một giao dịch. Chủ trọ đăng nhập là thấy đúng dữ liệu của mình.',
    icon: Building2,
  },
  {
    title: 'Phòng trống lên marketplace',
    body: 'Chủ trọ tạo tin từ phòng đang trống. Tin mới vào hàng chờ duyệt; bản sửa của tin đã đăng tạo bản chờ duyệt nhưng bản cũ vẫn hiển thị.',
    icon: DoorOpen,
  },
  {
    title: 'Hợp đồng, hóa đơn, hỗ trợ',
    body: 'Khách thuê xác nhận hợp đồng qua link email, nhận hóa đơn theo kỳ và gửi yêu cầu sửa chữa ngay trong cùng một tài khoản.',
    icon: FileSignature,
  },
];

const LEDGER = [
  { label: 'Hợp đồng', text: 'Chờ người thuê xác nhận → Đang hiệu lực', icon: ClipboardList },
  { label: 'Hóa đơn', text: 'Điện, nước, dịch vụ, hạn thanh toán theo kỳ', icon: ReceiptText },
  { label: 'Báo hư hỏng', text: 'Trao đổi hai chiều giữa khách thuê và chủ trọ', icon: Wrench },
];

export function LandingView() {
  const { status, user } = useAuth();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [listings, setListings] = useState<MarketplaceListingSummary[]>([]);

  useEffect(() => {
    api<PagedResponse<MarketplaceListingSummary>>(
      '/api/marketplace/listings?page=1&pageSize=3&sort=newest',
      {},
      { auth: false },
    )
      .then((result) => setListings(result.items))
      .catch(() => setListings([]));
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    gsap.registerPlugin(ScrollTrigger);

    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const context = gsap.context(() => {
        const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
        intro
          .from('.landing-nav', { y: -14, opacity: 0, duration: 0.5 })
          .from('.landing-headline > *', { y: 26, opacity: 0, duration: 0.8, stagger: 0.08 }, 0.05)
          .from('.landing-hero-actions', { y: 12, opacity: 0, duration: 0.5 }, 0.35)
          .from('.landing-hero-note', { opacity: 0, duration: 0.5 }, 0.45)
          .from('.landing-card', { y: 34, rotate: 2, opacity: 0, duration: 0.9, stagger: 0.12 }, 0.25);

        gsap.utils.toArray<HTMLElement>('.landing-reveal').forEach((element) => {
          gsap.from(element, {
            y: 26,
            opacity: 0,
            duration: 0.7,
            ease: 'expo.out',
            scrollTrigger: { trigger: element, start: 'top 88%', once: true },
          });
        });

        gsap.to('.landing-orbit', {
          y: -22,
          ease: 'none',
          scrollTrigger: { trigger: '.landing-hero', start: 'top top', end: 'bottom top', scrub: 0.6 },
        });
      }, root);

      return () => context.revert();
    });

    return () => mm.revert();
  }, [listings.length]);

  const dashboardHref = status === 'authenticated' ? homePathFor(user) : '/login';

  return (
    <div ref={rootRef} className="bg-bg text-ink min-h-dvh overflow-x-hidden">
      <header className="landing-nav mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-5 lg:px-8">
        <Link href="/" className="text-[24px] font-semibold tracking-[-0.03em] no-underline">
          Kasio<span className="text-brand">.</span>
        </Link>
        <nav className="flex items-center gap-1.5 text-[13px] font-semibold">
          <Link
            href="/marketplace"
            className="text-ink-soft hover:bg-surface rounded-lg px-3 py-2 no-underline transition-colors"
          >
            Tìm phòng
          </Link>
          <Link
            href={status === 'authenticated' ? dashboardHref : '/login'}
            className="border-line-strong bg-surface text-ink hover:bg-surface-alt rounded-lg border px-3.5 py-2 no-underline transition-colors"
          >
            {status === 'authenticated' ? 'Bảng điều khiển' : 'Đăng nhập'}
          </Link>
        </nav>
      </header>

      <main>
        <section className="landing-hero relative mx-auto grid w-full max-w-6xl gap-12 px-5 pt-10 pb-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:px-8 lg:pt-20 lg:pb-24">
          <div>
            <h1 className="landing-headline text-[clamp(38px,6.2vw,74px)] leading-[0.98] font-bold tracking-[-0.04em]">
              <span className="block">Nhà trọ vận hành</span>
              <span className="text-brand block">như một cuốn sổ.</span>
            </h1>
            <p className="landing-hero-actions text-ink-muted mt-6 max-w-[46ch] text-[15px] leading-relaxed">
              Từ bàn giao nhà trọ, đăng tin, ký hợp đồng đến hóa đơn và báo hư hỏng — mọi việc nằm
              trong một đường dây, đúng người, đúng trạng thái.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                className="bg-brand hover:bg-brand-hover inline-flex h-11 items-center gap-2 rounded-xl px-5 text-[14px] font-semibold text-white no-underline shadow-[0_10px_24px_-12px_rgba(29,92,73,0.65)] transition-colors"
                href="/marketplace"
              >
                Xem phòng đang cho thuê
                <ArrowRight className="size-4" />
              </Link>
              <Link
                className="border-line-strong bg-surface text-ink hover:bg-surface-alt inline-flex h-11 items-center gap-2 rounded-xl border px-5 text-[14px] font-semibold no-underline transition-colors"
                href={dashboardHref}
              >
                {status === 'authenticated' ? 'Vào bảng điều khiển' : 'Dành cho chủ trọ'}
              </Link>
            </div>

            <p className="landing-hero-note text-ink-muted mt-5 flex items-center gap-2 text-[12.5px]">
              <BadgeCheck className="text-brand size-4" />
              Không cần cài đặt. Đăng nhập bằng tài khoản được cấp hoặc OTP qua email.
            </p>
          </div>

          <div className="landing-orbit relative mx-auto w-full max-w-[460px]">
            <div className="bg-rail pointer-events-none absolute -inset-x-6 top-8 bottom-0 -z-10 rounded-[28px] opacity-[0.06]" />
            {listings.length > 0 ? (
              <div className="flex flex-col gap-3">
                {listings.map((listing, index) => (
                  <Link
                    key={listing.id}
                    href="/marketplace"
                    className="landing-card border-line bg-surface hover:border-brand/40 flex gap-3 overflow-hidden rounded-2xl border p-2.5 no-underline shadow-[0_18px_40px_-32px_rgba(19,25,22,0.5)] transition-colors"
                    style={{ marginLeft: index === 1 ? '22px' : index === 2 ? '44px' : undefined }}
                  >
                    <div className="bg-surface-alt h-[88px] w-[112px] shrink-0 overflow-hidden rounded-xl">
                      {listing.coverPhotoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={assetUrl(listing.coverPhotoUrl)}
                          alt={listing.title}
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 self-center">
                      <p className="line-clamp-1 text-[13.5px] font-semibold">{listing.title}</p>
                      <p className="text-ink-muted mt-0.5 line-clamp-1 text-[11.5px]">
                        {listing.ward}, {listing.province}
                      </p>
                      <p className="text-brand mt-1 text-[14px] font-bold tabular-nums">
                        {formatMoney(listing.rent)}
                        <span className="text-ink-muted text-[11px] font-medium"> / tháng</span>
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="landing-card border-line bg-surface rounded-2xl border p-6 shadow-[0_18px_40px_-32px_rgba(19,25,22,0.5)]">
                <p className="text-[13px] font-semibold">Tin đăng đã duyệt sẽ xuất hiện ở đây</p>
                <p className="text-ink-muted mt-1 text-[12.5px]">
                  Marketplace công khai danh sách phòng đang cho thuê từ các chủ trọ trên Kasio.
                </p>
              </div>
            )}

            <div className="landing-card border-line bg-surface mt-3 rounded-2xl border p-4 shadow-[0_18px_40px_-34px_rgba(19,25,22,0.5)]">
              <p className="text-[10.5px] font-semibold tracking-[0.09em] uppercase text-ink-muted">
                Sổ vận hành
              </p>
              <ul className="mt-2.5 grid list-none gap-2.5 p-0">
                {LEDGER.map((entry) => (
                  <li key={entry.label} className="flex items-start gap-2.5">
                    <entry.icon className="text-brand mt-0.5 size-4 shrink-0" />
                    <div>
                      <p className="text-[12.5px] font-semibold">{entry.label}</p>
                      <p className="text-ink-muted text-[11.5px]">{entry.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="border-line bg-surface border-y">
          <div className="landing-reveal mx-auto w-full max-w-6xl px-5 py-16 lg:px-8 lg:py-20">
            <div className="grid gap-5 lg:grid-cols-[0.7fr_1.3fr] lg:gap-12">
              <div>
                <h2 className="text-[clamp(26px,3.2vw,40px)] leading-[1.05] font-bold tracking-[-0.03em]">
                  Một đường dây,
                  <br />
                  bốn vai trò.
                </h2>
                <p className="text-ink-muted mt-4 max-w-[34ch] text-[14px]">
                  Mỗi vai trò chỉ thấy việc của mình. Quyền do API quyết định, giao diện không hiện
                  hành động ngoài quyền.
                </p>
              </div>

              <ol className="m-0 grid list-none gap-0 p-0">
                {STEPS.map((step, index) => (
                  <li key={step.title} className="border-line relative flex gap-4 border-t py-5 first:border-t-0 first:pt-0">
                    <span className="text-faint w-7 shrink-0 pt-0.5 font-mono text-[12px] tabular-nums">
                      0{index + 1}
                    </span>
                    <div>
                      <h3 className="flex items-center gap-2 text-[16px] font-semibold">
                        <step.icon className="text-brand size-4" />
                        {step.title}
                      </h3>
                      <p className="text-ink-muted mt-1.5 max-w-[58ch] text-[13px] leading-relaxed">
                        {step.body}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 py-16 lg:px-8 lg:py-24">
          <div className="landing-reveal grid gap-4 lg:grid-cols-2">
            <div className="bg-rail flex flex-col justify-between rounded-2xl p-6 text-white lg:p-8">
              <div>
                <h2 className="text-[26px] leading-tight font-bold tracking-[-0.03em]">
                  Bắt đầu từ danh sách phòng thật.
                </h2>
                <p className="mt-3 max-w-[38ch] text-[13.5px] text-[#b7c4bc]">
                  Marketplace chỉ hiển thị tin đã được duyệt. Mỗi tin gắn với một phòng, một cơ sở và
                  một chủ trọ cụ thể.
                </p>
              </div>
              <Link
                className="mt-8 inline-flex h-10 w-fit items-center gap-2 rounded-lg bg-white/10 px-4 text-[13px] font-semibold text-white no-underline transition-colors hover:bg-white/15"
                href="/marketplace"
              >
                Mở marketplace <ArrowRight className="size-4" />
              </Link>
            </div>

            <div className="border-line bg-surface rounded-2xl border p-6 lg:p-8">
              <h2 className="text-[26px] leading-tight font-bold tracking-[-0.03em]">
                Đã có tài khoản?
              </h2>
              <p className="text-ink-muted mt-3 max-w-[40ch] text-[13.5px]">
                Chủ trọ, quản lý và nhân viên đăng nhập bằng mật khẩu. Khách thuê đăng nhập bằng mã
                OTP gửi tới email nhận hợp đồng.
              </p>
              <div className="mt-7 flex flex-wrap gap-2.5">
                <Link
                  className="bg-brand hover:bg-brand-hover inline-flex h-10 items-center gap-2 rounded-lg px-4 text-[13px] font-semibold text-white no-underline transition-colors"
                  href="/login"
                >
                  Đăng nhập <ArrowRight className="size-4" />
                </Link>
                <Link
                  className="border-line-strong bg-surface text-ink hover:bg-surface-alt inline-flex h-10 items-center rounded-lg border px-4 text-[13px] font-semibold no-underline transition-colors"
                  href="/marketplace"
                >
                  Chỉ xem phòng
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-line border-t">
        <div className="text-ink-muted mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-6 text-[12px] lg:px-8">
          <span>Kasio — quản lý và cho thuê phòng trọ.</span>
          <span>Nhà trọ · Hợp đồng · Hóa đơn · Hỗ trợ</span>
        </div>
      </footer>
    </div>
  );
}
