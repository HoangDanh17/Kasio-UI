'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { homePathFor, useAuth } from '@/auth/AuthProvider';
import { roleLabel } from '@/lib/roles';
import { AlertIcon, BuildingIcon, ContractIcon, DoorIcon, LogoutIcon, UsersIcon } from './ui';
import { cn } from '@/lib/utils';

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout, has } = useAuth();
  const pathname = usePathname();
  const mainRef = useRef<HTMLElement | null>(null);
  const isAdmin = user?.roleName === 'admin';
  const isRenter = user?.roleName === 'renter';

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

  const links: { to: string; label: string; icon: ReactNode; end?: boolean; code?: string }[] =
    isAdmin
      ? [
          { to: '/admin/tenants', label: 'Nhà trọ', icon: <BuildingIcon /> },
          { to: '/admin/lease-templates', label: 'Mẫu hợp đồng', icon: <ContractIcon /> },
        ]
      : isRenter
        ? [
            { to: '/renter/leases', label: 'Hợp đồng của tôi', icon: <ContractIcon /> },
            { to: '/renter/invoices', label: 'Hóa đơn', icon: <ContractIcon /> },
            { to: '/renter/tickets', label: 'Báo hư hỏng', icon: <AlertIcon /> },
          ]
        : [
            { to: '/owner', label: 'Tổng quan', icon: <BuildingIcon />, end: true },
            { to: '/owner/rooms', label: 'Phòng', icon: <DoorIcon />, code: 'room.read' },
            { to: '/owner/leases', label: 'Hợp đồng', icon: <ContractIcon />, code: 'lease.read' },
            { to: '/owner/invoices', label: 'Hóa đơn', icon: <ContractIcon />, code: 'invoice.read' },
            { to: '/owner/tickets', label: 'Báo hư hỏng', icon: <AlertIcon />, code: 'ticket.read' },
            {
              to: '/owner/lease-templates',
              label: 'Mẫu hợp đồng',
              icon: <ContractIcon />,
              code: 'lease.template.manage',
            },
            { to: '/owner/staff', label: 'Nhân sự', icon: <UsersIcon />, code: 'user.read' },
          ].filter((link) => !link.code || has(link.code));

  return (
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="bg-rail text-rail-ink flex flex-col gap-4 px-4 py-5 lg:sticky lg:top-0 lg:h-dvh lg:gap-6">
        <Link href={homePathFor(user)} className="text-2xl font-semibold tracking-[-0.02em] text-white no-underline">
          Kasio<span className="text-[#6fbf9a]">.</span>
        </Link>
        <p className="text-rail-muted -mt-3 text-[10.5px] font-medium tracking-[0.09em] uppercase">
          {roleLabel(user?.roleName ?? '')}
        </p>

        <nav className="flex flex-row flex-wrap gap-1 lg:flex-col" aria-label="Điều hướng chính">
          {links.map((link) => {
            const active = 'end' in link && link.end ? pathname === link.to : pathname === link.to || pathname.startsWith(`${link.to}/`);

            return (
              <Link
                key={link.to}
                href={link.to}
                className={cn(
                  'text-rail-muted hover:text-rail-ink flex items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium no-underline transition-colors hover:bg-white/6',
                  active && 'text-white bg-white/10 [&_svg]:text-[#8fd6b4]',
                )}
              >
                {link.icon}
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto flex flex-row items-center justify-between gap-3 border-t border-white/10 pt-3.5 lg:flex-col lg:items-stretch">
          <div className="text-rail-muted flex flex-col gap-0.5 text-xs">
            <strong className="text-[13px] text-white">{user?.fullName}</strong>
            <span className="break-all">{user?.email}</span>
          </div>
          <button
            type="button"
            className="text-rail-muted hover:text-rail-ink flex cursor-pointer items-center gap-2 border-0 bg-transparent p-0 text-[13px]"
            onClick={() => void logout()}
          >
            <LogoutIcon />
            Đăng xuất
          </button>
        </div>
      </aside>

      <main ref={mainRef} className="w-full min-w-0 px-5 pt-6 pb-14 lg:px-8 lg:pt-8 xl:px-10">{children}</main>
    </div>
  );
}
