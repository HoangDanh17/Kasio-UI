'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import { MenuIcon, XIcon } from 'lucide-react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBookOpen,
  faBuilding,
  faBullhorn,
  faCalendarCheck,
  faClipboardCheck,
  faClockRotateLeft,
  faDoorOpen,
  faFileContract,
  faFileInvoiceDollar,
  faFileSignature,
  faGaugeHigh,
  faScrewdriverWrench,
  faUserGroup,
} from '@fortawesome/free-solid-svg-icons';
import { useAuth } from '@/auth/AuthProvider';
import { roleLabel } from '@/lib/roles';
import { LogoutIcon } from './ui';
import { ChangePasswordDialog } from './ChangePasswordDialog';
import { NotificationBell } from './NotificationBell';
import { cn } from '@/lib/utils';

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout, has } = useAuth();
  const pathname = usePathname();
  const mainRef = useRef<HTMLElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const progressStarted = useRef(false);
  const [navigating, setNavigating] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const isAdmin = user?.roleName === 'admin';
  const isRenter = user?.roleName === 'renter';
  const isManager = user?.roleName === 'manager';

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest('a') : null;

      if (!(target instanceof HTMLAnchorElement)) return;
      if (target.target === '_blank' || target.hasAttribute('download')) return;
      if (target.origin !== window.location.origin) return;
      if (target.href === window.location.href) return;

      setNavigating(true);
    };

    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  useEffect(() => {
    setNavigating(false);
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileNavOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileNavOpen(false);
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileNavOpen]);

  useEffect(() => {
    if (!navigating) return;
    const timer = window.setTimeout(() => setNavigating(false), 8000);
    return () => window.clearTimeout(timer);
  }, [navigating]);

  useEffect(() => {
    const bar = progressRef.current;

    if (!bar) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (navigating) {
      progressStarted.current = true;
      gsap.killTweensOf(bar);
      gsap.set(bar, { opacity: 1, width: '0%' });
      gsap.to(bar, {
        width: '82%',
        duration: reduceMotion ? 0 : 2.2,
        ease: 'power2.out',
      });
      return;
    }

    if (!progressStarted.current) return;

    progressStarted.current = false;
    gsap.killTweensOf(bar);
    gsap.to(bar, {
      width: '100%',
      duration: reduceMotion ? 0 : 0.2,
      ease: 'power1.out',
      onComplete: () => {
        gsap.to(bar, {
          opacity: 0,
          duration: reduceMotion ? 0 : 0.25,
          delay: reduceMotion ? 0 : 0.12,
          onComplete: () => gsap.set(bar, { width: '0%' }),
        });
      },
    });
  }, [navigating]);

  useEffect(() => {
    const main = mainRef.current;

    if (!main) {
      return;
    }

    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(
        Array.from(main.children),
        { y: 12, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.45,
          ease: 'expo.out',
          stagger: 0.06,
          clearProps: 'opacity,transform',
        },
      );
    });

    return () => mm.revert();
  }, [pathname]);

  const navIcon = (icon: Parameters<typeof FontAwesomeIcon>[0]['icon']) => (
    <FontAwesomeIcon icon={icon} className="size-4 shrink-0" aria-hidden="true" />
  );
  const links: { to: string; label: string; icon: ReactNode; end?: boolean; code?: string }[] =
    isAdmin
      ? [
          { to: '/admin/tenants', label: 'Nhà trọ', icon: navIcon(faBuilding) },
          { to: '/admin/listings', label: 'Duyệt tin', icon: navIcon(faClipboardCheck) },
          { to: '/admin/lease-templates', label: 'Mẫu hợp đồng', icon: navIcon(faFileContract) },
          { to: '/audit', label: 'Nhật ký', icon: navIcon(faClockRotateLeft) },
        ]
      : isRenter
        ? [
            { to: '/renter/leases', label: 'Hợp đồng của tôi', icon: navIcon(faFileSignature) },
            { to: '/renter/invoices', label: 'Hóa đơn', icon: navIcon(faFileInvoiceDollar) },
            { to: '/renter/house-rules', label: 'Nội quy nhà trọ', icon: navIcon(faBookOpen) },
            { to: '/renter/tickets', label: 'Báo hư hỏng', icon: navIcon(faScrewdriverWrench) },
          ]
        : [
            { to: '/owner', label: 'Tổng quan', icon: navIcon(faGaugeHigh), end: true },
            { to: '/owner/rooms', label: 'Phòng', icon: navIcon(faDoorOpen), code: 'room.read' },
            { to: '/owner/leases', label: 'Hợp đồng', icon: navIcon(faFileSignature), code: 'lease.read' },
            { to: '/owner/listings', label: 'Tin đăng', icon: navIcon(faBullhorn), code: 'listing.read' },
            { to: '/owner/viewing-requests', label: 'Yêu cầu xem', icon: navIcon(faCalendarCheck), code: 'listing.read' },
            { to: '/owner/invoices', label: 'Hóa đơn', icon: navIcon(faFileInvoiceDollar), code: 'invoice.read' },
            { to: '/owner/tickets', label: 'Báo hư hỏng', icon: navIcon(faScrewdriverWrench), code: 'ticket.read' },
            { to: '/owner/house-rules', label: 'Nội quy nhà trọ', icon: navIcon(faBookOpen) },
            { to: '/owner/staff', label: 'Nhân sự', icon: navIcon(faUserGroup), code: 'user.read' },
            { to: '/audit', label: 'Nhật ký', icon: navIcon(faClockRotateLeft), code: 'audit.read' },
          ]
            .filter((link) => !link.code || has(link.code))
            .filter((link) => !isManager || (link.to !== '/owner/leases' && link.to !== '/owner/listings'));

  return (
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)]">
      <div
        ref={progressRef}
        className="bg-brand fixed inset-x-0 top-0 z-[90] h-[3px] w-0 origin-left opacity-0 shadow-[0_0_10px_rgba(15,76,92,0.45)]"
        role="progressbar"
        aria-hidden={!navigating}
        aria-label="Đang chuyển trang"
      />
      <aside
        className={cn(
          'bg-rail text-rail-ink relative z-30 flex flex-col gap-4 px-4 py-5 lg:sticky lg:top-0 lg:h-dvh lg:gap-6',
          mobileNavOpen && 'max-h-dvh overflow-y-auto lg:max-h-none lg:overflow-visible',
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <Link href="/" aria-label="Kasio" className="inline-flex items-center no-underline">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/kasio-logo-nen-toi.png"
              alt="Kasio"
              className="h-8 w-auto rounded-md object-contain"
            />
          </Link>
          <div className="flex items-center gap-1.5">
            <NotificationBell />
            <button
              type="button"
              className="text-rail-muted hover:text-rail-ink flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border-0 bg-white/5 transition-colors hover:bg-white/10 lg:hidden"
              aria-label={mobileNavOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
              aria-expanded={mobileNavOpen}
              aria-controls="app-mobile-nav"
              onClick={() => setMobileNavOpen((open) => !open)}
            >
              {mobileNavOpen ? <XIcon className="size-5" /> : <MenuIcon className="size-5" />}
            </button>
          </div>
        </div>
        <p className="text-rail-muted -mt-3 text-[10.5px] font-medium tracking-[0.09em] uppercase">
          {roleLabel(user?.roleName ?? '')}
        </p>

        <nav
          id="app-mobile-nav"
          className={cn('flex-col gap-1 lg:flex', mobileNavOpen ? 'flex' : 'hidden')}
          aria-label="Điều hướng chính"
        >
          {links.map((link) => {
            const active = 'end' in link && link.end ? pathname === link.to : pathname === link.to || pathname.startsWith(`${link.to}/`);

            return (
              <Link
                key={link.to}
                href={link.to}
                onClick={() => setMobileNavOpen(false)}
                className={cn(
                  'text-rail-muted hover:text-rail-ink flex min-h-11 items-center gap-2.5 rounded-lg px-2.5 py-2.5 font-medium whitespace-nowrap no-underline transition-colors hover:bg-white/6 lg:min-h-0 lg:py-2',
                  active && 'text-white bg-white/10 [&_svg]:text-[#8ec6d2]',
                )}
              >
                {link.icon}
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        <div
          className={cn(
            'border-t border-white/10 pt-3.5 lg:mt-auto lg:flex lg:flex-col lg:items-stretch lg:gap-3',
            mobileNavOpen ? 'mt-2 flex flex-col gap-3' : 'hidden',
          )}
        >
          <div className="text-rail-muted flex flex-col gap-0.5 text-xs">
            <strong className="text-[13px] text-white">{user?.fullName}</strong>
            <span className="break-all">{user?.email}</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 lg:flex-col lg:items-stretch lg:gap-2">
            <ChangePasswordDialog />
            <button
              type="button"
              className="text-rail-muted hover:text-rail-ink flex min-h-11 cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-[13px] lg:min-h-0"
              onClick={() => void logout()}
            >
              <LogoutIcon />
              Đăng xuất
            </button>
          </div>
        </div>
      </aside>

      <main
        ref={mainRef}
        className="w-full min-w-0 px-4 pt-5 pb-14 sm:px-5 lg:px-8 lg:pt-8 xl:px-10"
      >
        {children}
      </main>
    </div>
  );
}
