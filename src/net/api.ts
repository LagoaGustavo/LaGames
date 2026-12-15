/** Chamadas HTTP às salas (docs/fase-1-salas.md, 3.1). */

export class ErroDeRede extends Error {}

export async function criarSala(jogo: string): Promise<string> {
  let resposta: Response;
  try {
    resposta = await fetch('/api/salas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jogo }),
    });
  } catch {
    throw new ErroDeRede('Sem conexão com o servidor.');
  }
  if (!resposta.ok) throw new ErroDeRede('Não foi possível criar a sala. Tente de novo.');
  const { codigo } = (await resposta.json()) as { codigo: string };
  return codigo;
}

/** De qual jogo é a sala; `null` se ela não existe. */
export async function consultarSala(codigo: string): Promise<{ jogo: string } | null> {
  let resposta: Response;
  try {
    resposta = await fetch(`/api/salas/${encodeURIComponent(codigo)}`);
  } catch {
    throw new ErroDeRede('Sem conexão com o servidor.');
  }
  if (resposta.status === 404) return null;
  if (!resposta.ok) throw new ErroDeRede('Não foi possível consultar a sala. Tente de novo.');
  return (await resposta.json()) as { jogo: string };
}
