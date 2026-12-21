import type { ReactNode } from 'react';
import { RoleGate } from '@/components/RoleGate';

export default function OwnerLayout({ children }: { children: ReactNode }) {
  return <RoleGate roles={['owner', 'manager']}>{children}</RoleGate>;
}
