import type { Complex } from '@/types/quantum';

export const createComplex = (re: number = 0, im: number = 0): Complex => ({ re, im });

export const complexAdd = (a: Complex, b: Complex): Complex => ({
  re: a.re + b.re,
  im: a.im + b.im,
});

export const complexSub = (a: Complex, b: Complex): Complex => ({
  re: a.re - b.re,
  im: a.im - b.im,
});

export const complexMul = (a: Complex, b: Complex): Complex => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});

export const complexScale = (a: Complex, s: number): Complex => ({
  re: a.re * s,
  im: a.im * s,
});

export const complexConjugate = (a: Complex): Complex => ({
  re: a.re,
  im: -a.im,
});

export const complexMagnitudeSq = (a: Complex): number => a.re * a.re + a.im * a.im;

export const complexMagnitude = (a: Complex): number => Math.sqrt(complexMagnitudeSq(a));

export const complexEquals = (a: Complex, b: Complex, epsilon: number = 1e-10): boolean =>
  Math.abs(a.re - b.re) < epsilon && Math.abs(a.im - b.im) < epsilon;

export const complexFormat = (a: Complex, precision: number = 4): string => {
  const re = Number(a.re.toFixed(precision));
  const im = Number(a.im.toFixed(precision));
  if (im === 0) return `${re}`;
  if (re === 0) return im === 1 ? 'i' : im === -1 ? '-i' : `${im}i`;
  const imStr = im > 0 ? `+${im === 1 ? '' : im}i` : `-${im === -1 ? '' : Math.abs(im)}i`;
  return `${re}${imStr}`;
};

export const ZERO: Complex = createComplex(0, 0);
export const ONE: Complex = createComplex(1, 0);
export const I: Complex = createComplex(0, 1);
