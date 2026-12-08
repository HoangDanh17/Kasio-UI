const ROLE_LABELS: Record<string, string> = {
  admin: 'Platform admin',
  owner: 'Chủ trọ',
  manager: 'Quản lý',
  renter: 'Khách thuê',
};

export function roleLabel(name: string): string {
  return ROLE_LABELS[name] ?? name;
}
