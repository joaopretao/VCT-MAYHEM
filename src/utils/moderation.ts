const BLOCKED_TERMS = [
  'arrombad',
  'bucet',
  'caralh',
  'cuzao',
  'estupr',
  'favelad',
  'hitler',
  'macac',
  'nazist',
  'nigger',
  'nigga',
  'pedofil',
  'piroca',
  'porra',
  'puta',
  'puto',
  'retardad',
  'vagabund',
  'viado',
  'viadinh',
  'xoxot',
];

function normalizeForCheck(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/@/g, 'a')
    .replace(/4/g, 'a')
    .replace(/3/g, 'e')
    .replace(/1/g, 'i')
    .replace(/0/g, 'o')
    .replace(/5/g, 's')
    .replace(/[^a-z0-9]/g, '');
}

export function containsOffensiveText(input: string): boolean {
  const normalized = normalizeForCheck(input);
  if (!normalized) return false;
  return BLOCKED_TERMS.some(term => normalized.includes(term));
}

export function stripUnsafeChars(input: string): string {
  return input.replace(/[<>]/g, '').trim();
}
