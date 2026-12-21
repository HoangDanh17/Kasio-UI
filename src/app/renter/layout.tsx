import type { ReactNode } from 'react';
import { RoleGate } from '@/components/RoleGate';

export default function RenterLayout({ children }: { children: ReactNode }) {
  return <RoleGate roles={['renter']}>{children}</RoleGate>;
}
