/**
 * Quem eu sou em cada sala (docs/fase-1-salas.md, 4.2).
 *
 * - A chave de cada sala fica no sessionStorage: é por aba, então duas abas
 *   são dois jogadores (é assim que testamos sem vários celulares).
 * - A última sala fica no localStorage, para o "Voltar para a sala" da home
 *   depois que o app foi fechado.
 */

export interface Identidade {
  nome: string;
  chave: string;
}

export interface UltimaSala {
  codigo: string;
  nome: string;
}

const chaveDaSessao = (codigo: string) => `lagames:sala:${codigo}`;
const ULTIMA_SALA = 'lagames:ultima-sala';
const ULTIMO_NOME = 'lagames:nome';

function lerJson<T>(armazenamento: Storage, chave: string): T | null {
  try {
    return JSON.parse(armazenamento.getItem(chave) ?? 'null') as T | null;
  } catch {
    return null;
  }
}

/** Segredo aleatório. Não usa crypto.randomUUID, que não existe fora de HTTPS (teste na rede local). */
function novaChave(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function identidadeDaSala(codigo: string): Identidade | null {
  const salva = lerJson<Identidade>(sessionStorage, chaveDaSessao(codigo));
  return salva && typeof salva.nome === 'string' && typeof salva.chave === 'string' ? salva : null;
}

/** Guarda o nome desta aba na sala, mantendo a chave se já existir. */
export function salvarIdentidade(codigo: string, nome: string): Identidade {
  const identidade = { nome, chave: identidadeDaSala(codigo)?.chave ?? novaChave() };
  sessionStorage.setItem(chaveDaSessao(codigo), JSON.stringify(identidade));
  localStorage.setItem(ULTIMO_NOME, nome);
  return identidade;
}

export function esquecerIdentidade(codigo: string): void {
  sessionStorage.removeItem(chaveDaSessao(codigo));
}

export function ultimaSala(): UltimaSala | null {
  const salva = lerJson<UltimaSala>(localStorage, ULTIMA_SALA);
  return salva && typeof salva.codigo === 'string' && typeof salva.nome === 'string' ? salva : null;
}

export function lembrarUltimaSala(sala: UltimaSala): void {
  localStorage.setItem(ULTIMA_SALA, JSON.stringify(sala));
}

/** Esquece a última sala (de um código específico, ou qualquer uma). */
export function esquecerUltimaSala(codigo?: string): void {
  if (codigo === undefined || ultimaSala()?.codigo === codigo) localStorage.removeItem(ULTIMA_SALA);
}

/** O último nome usado, para já vir preenchido. */
export function ultimoNome(): string {
  return localStorage.getItem(ULTIMO_NOME) ?? '';
}
