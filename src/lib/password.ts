export const PASSWORD_HINT =
  'Ít nhất 8 ký tự, gồm chữ in hoa, chữ số và ký tự đặc biệt. Ví dụ: Kasio@2026';

export function meetsPasswordPolicy(password: string): boolean {
  return (
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^a-zA-Z0-9]/.test(password)
  );
}
