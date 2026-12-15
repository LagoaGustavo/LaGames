/**
 * Worker do LaGames.
 *
 * Os arquivos do PWA são servidos direto pela Cloudflare; só /api/* chega aqui
 * (ver "run_worker_first" em wrangler.jsonc).
 *
 *   GET  /api/saude                 o servidor está no ar?
 *   POST /api/salas   { jogo }      cria uma sala → { codigo }
 *   GET  /api/salas/:codigo         a sala existe? de qual jogo? → { jogo } ou 404
 *   GET  /api/salas/:codigo/ws      WebSocket da sala
 */
import { codigoValido } from '../src/core/sala/contrato';
import { regrasDe } from './jogos';

export { Sala } from './sala';

const TENTATIVAS_DE_CODIGO = 20;

function erro(status: number, mensagem: string): Response {
  return Response.json({ erro: mensagem }, { status });
}

function sortearCodigo(): string {
  const [n] = crypto.getRandomValues(new Uint32Array(1));
  return String(n % 10_000).padStart(4, '0');
}

function sala(env: Env, codigo: string) {
  return env.SALAS.getByName(`sala:${codigo}`);
}

async function criarSala(request: Request, env: Env): Promise<Response> {
  const corpo = (await request.json().catch(() => null)) as { jogo?: unknown } | null;
  const jogo = corpo?.jogo;
  if (typeof jogo !== 'string' || !regrasDe(jogo)) return erro(400, 'jogo_invalido');

  for (let tentativa = 0; tentativa < TENTATIVAS_DE_CODIGO; tentativa++) {
    const codigo = sortearCodigo();
    if (await sala(env, codigo).reservar(codigo, jogo)) return Response.json({ codigo }, { status: 201 });
  }
  return erro(503, 'sem_codigo_livre');
}

export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === '/api/saude') return Response.json({ ok: true, app: 'lagames' });

    if (pathname === '/api/salas') {
      if (request.method !== 'POST') return erro(405, 'metodo_nao_permitido');
      return criarSala(request, env);
    }

    const rotaDaSala = pathname.match(/^\/api\/salas\/([^/]+)(\/ws)?$/);
    if (rotaDaSala) {
      const [, codigo, ws] = rotaDaSala;
      if (!codigoValido(codigo)) return erro(404, 'sala_nao_encontrada');
      if (ws) {
        if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return erro(426, 'esperado_websocket');
        return sala(env, codigo).fetch(request);
      }
      const info = await sala(env, codigo).info();
      return info ? Response.json(info) : erro(404, 'sala_nao_encontrada');
    }

    return erro(404, 'nao_encontrado');
  },
} satisfies ExportedHandler<Env>;
