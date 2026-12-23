import { expect, it } from 'vitest';
import { teclaFisica } from './teclaFisica';

const tecla = (key: string, mais = {}) => teclaFisica({ key, ctrlKey: false, metaKey: false, altKey: false, repeat: false, ...mais });

it('letras com e sem acento, e os comandos', () => {
  expect(['a', 'Á', 'ç', 'Õ', 'Enter', 'Backspace', 'ArrowLeft', 'ArrowRight'].map((k) => tecla(k))).toEqual(['a', 'a', 'c', 'o', 'tenta', 'apaga', 'esquerda', 'direita']);
});

it('ignora o que não é do jogo', () => {
  expect(['1', ' ', 'F5', 'Dead', 'Tab', 'ß', '´'].map((k) => tecla(k))).toEqual(Array(7).fill(null));
  expect(['ctrlKey', 'metaKey', 'altKey'].map((k) => tecla('r', { [k]: true }))).toEqual([null, null, null]);
});

it('tecla presa: só apagar e andar se repetem', () => {
  expect(['a', 'Enter', 'Backspace', 'ArrowLeft'].map((k) => tecla(k, { repeat: true }))).toEqual([null, null, 'apaga', 'esquerda']);
});
