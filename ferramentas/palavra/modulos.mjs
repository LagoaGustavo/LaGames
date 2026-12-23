// O texto dos módulos .ts que vão para o app. As listas moram em arquivos só delas, com o aviso de
// licença no topo: é o que a LGPL 3 e a MPL 2.0 pedem de quem publica algo derivado do VERO.

import { FONTES } from './fontes.mjs'

const AVISO = `// ATENÇÃO: este arquivo não segue a licença do resto do LaGames.
// Lista derivada do VERO, Verificador Ortográfico Livre, versão 3.2.
// Copyright (C) 2006 - 2013 por Raimundo Santos Moura <raimundo.smoura@gmail.com> e colaboradores.
// MODIFICADA em ${FONTES.baixadas.split('-').reverse().join('/')} para o LaGames: expandida, filtrada para 5 letras e reagrupada.
//
// Pode ser redistribuída e modificada nos termos da GNU Lesser General Public License versão 3 e da
// Mozilla Public License. SEM NENHUMA GARANTIA. O programa que a gerou, os créditos e os textos
// completos das licenças estão em ferramentas/palavra/ (CREDITOS.md).
//
// This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of
// the MPL was not distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
//
// GERADO por ferramentas/palavra/gerar.mjs. Não edite à mão: mude os critérios e gere de novo.
`

/** Quebra uma lista em linhas de até 100 letras. */
function emLinhas(palavras) {
  const linhas = ['']
  for (const p of palavras)
    if (linhas.at(-1).length + 1 + p.length > 100) linhas.push(p)
    else linhas[linhas.length - 1] += (linhas.at(-1) ? ' ' : '') + p
  return linhas.join('\n')
}

export const moduloAceitas = (texto, total) => `${AVISO}
// ${total} palavras que valem como palpite, uma grafia para cada combinação de letras. Formato: as 3
// letras finais e, coladas, as 2 iniciais de cada palavra. "nto cacepi" = canto, cento, pinto.
// Quem abre a lista é o leitor.ts.
export const ACEITAS_COMPACTAS = \`
${texto}
\`;
`

export const moduloSorteaveis = (palavras) => `${AVISO}
// As ${palavras.length} palavras que podem ser a resposta, em ordem alfabética, com o acento certo. Todas estão
// nas aceitas. Aqui não se diz qual é palavra do dia nem quando.
export const SORTEAVEIS: readonly string[] = \`
${emLinhas(palavras)}
\`
  .trim()
  .split(/\\s+/);
`

export const moduloLeitor = () => `// Abre a lista compacta de aceitas.ts. GERADO por ferramentas/palavra/gerar.mjs.
import { ACEITAS_COMPACTAS } from './aceitas';

/** A palavra sem acento e com ç = c: o que se digita e o que se compara. */
export const chave = (palavra: string): string =>
  palavra
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\\u0300-\\u036f]/g, '');

/** Mapa de chave para a grafia que se mostra: "lapis" → "lápis". Abra uma vez só e guarde. */
export function lerAceitas(): Map<string, string> {
  const aceitas = new Map<string, string>();
  for (const grupo of ACEITAS_COMPACTAS.trim().split(/\\s+/)) {
    const final = grupo.slice(0, 3);
    for (let i = 3; i < grupo.length; i += 2) {
      const palavra = grupo.slice(i, i + 2) + final;
      aceitas.set(chave(palavra), palavra);
    }
  }
  return aceitas;
}
`
