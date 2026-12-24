/** Rodada grande só à mão, antes de publicar: MAHJONG_LONGO=1 npx vitest run src/games/mahjong/motor. */
export const LONGO = import.meta.env.MAHJONG_LONGO === '1';
/** Para os testes em volume. */
export const PESADO = { timeout: LONGO ? 600_000 : 60_000 };
