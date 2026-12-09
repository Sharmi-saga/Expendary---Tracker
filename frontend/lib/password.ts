export type PasswordCheck = { key: string; label: string; ok: boolean };

export function checkPassword(pw: string): PasswordCheck[] {
  return [
    { key: 'len', label: '8-64 characters', ok: pw.length >= 8 && pw.length <= 64 },
    { key: 'upper', label: 'One uppercase letter (A-Z)', ok: /[A-Z]/.test(pw) },
    { key: 'lower', label: 'One lowercase letter (a-z)', ok: /[a-z]/.test(pw) },
    { key: 'num', label: 'One number (0-9)', ok: /\d/.test(pw) },
    { key: 'sym', label: 'One special character (! @ # $ ...)', ok: /[^A-Za-z0-9\s]/.test(pw) },
    { key: 'space', label: 'No spaces', ok: pw.length > 0 && !/\s/.test(pw) },
  ];
}

export function isStrongPassword(pw: string): boolean {
  return checkPassword(pw).every((c) => c.ok);
}

export const PASSWORD_RULE_TEXT =
  'Password must be 8-64 characters with an uppercase letter, a lowercase letter, a number and a special character, and no spaces.';
