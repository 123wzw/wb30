import type { Complex } from '@/types/quantum';
import { complexAdd, complexMul, createComplex, ZERO } from './complex';

export type Matrix = Complex[][];

export const createMatrix = (rows: number, cols: number): Matrix =>
  Array.from({ length: rows }, () => Array.from({ length: cols }, () => createComplex()));

export const createIdentity = (size: number): Matrix => {
  const m = createMatrix(size, size);
  for (let i = 0; i < size; i++) {
    m[i][i] = createComplex(1, 0);
  }
  return m;
};

export const matrixAdd = (a: Matrix, b: Matrix): Matrix => {
  const rows = a.length;
  const cols = a[0].length;
  const result = createMatrix(rows, cols);
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      result[i][j] = complexAdd(a[i][j], b[i][j]);
    }
  }
  return result;
};

export const matrixMul = (a: Matrix, b: Matrix): Matrix => {
  const rows = a.length;
  const cols = b[0].length;
  const inner = b.length;
  const result = createMatrix(rows, cols);
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      let sum: Complex = ZERO;
      for (let k = 0; k < inner; k++) {
        sum = complexAdd(sum, complexMul(a[i][k], b[k][j]));
      }
      result[i][j] = sum;
    }
  }
  return result;
};

export const tensorProduct = (a: Matrix, b: Matrix): Matrix => {
  const rowsA = a.length;
  const colsA = a[0].length;
  const rowsB = b.length;
  const colsB = b[0].length;
  const result = createMatrix(rowsA * rowsB, colsA * colsB);
  for (let i = 0; i < rowsA; i++) {
    for (let j = 0; j < colsA; j++) {
      for (let k = 0; k < rowsB; k++) {
        for (let l = 0; l < colsB; l++) {
          result[i * rowsB + k][j * colsB + l] = complexMul(a[i][j], b[k][l]);
        }
      }
    }
  }
  return result;
};

export const tensorProductVec = (a: Complex[], b: Complex[]): Complex[] => {
  const result: Complex[] = [];
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      result.push(complexMul(a[i], b[j]));
    }
  }
  return result;
};

export const applyMatrixToVector = (m: Matrix, v: Complex[]): Complex[] => {
  const rows = m.length;
  const cols = m[0].length;
  const result: Complex[] = [];
  for (let i = 0; i < rows; i++) {
    let sum: Complex = ZERO;
    for (let j = 0; j < cols; j++) {
      sum = complexAdd(sum, complexMul(m[i][j], v[j]));
    }
    result.push(sum);
  }
  return result;
};

export const kronMany = (...matrices: Matrix[]): Matrix => {
  if (matrices.length === 0) return [[createComplex(1, 0)]];
  let result = matrices[0];
  for (let i = 1; i < matrices.length; i++) {
    result = tensorProduct(result, matrices[i]);
  }
  return result;
};
