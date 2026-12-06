// The board's QR holds "https://<site>/pair?code=12345678"; a typed code is 8 digits.
export function parseCode(input: string): string | null {
  const text = input.trim();
  const found = /[?&]code=(\d{8})(?!\d)/.exec(text);
  if (found) return found[1];
  const digits = text.replace(/\s/g, "");
  return /^\d{8}$/.test(digits) ? digits : null;
}
