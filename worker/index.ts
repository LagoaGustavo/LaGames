/**
 * Worker do LaGames.
 *
 * Os arquivos do PWA são servidos direto pela Cloudflare; só /api/* chega aqui
 * (ver "run_worker_first" em wrangler.jsonc). A partir da Fase 1, as salas
 * online (Durable Objects) entram por este arquivo.
 */
export default {
  async fetch(request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/api/saude') {
      return Response.json({ ok: true, app: 'lagames' });
    }

    return Response.json({ erro: 'nao_encontrado' }, { status: 404 });
  },
} satisfies ExportedHandler<Env>;
