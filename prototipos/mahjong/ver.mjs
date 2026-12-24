import { formacoes } from './formacoes.mjs';
import { conferir } from './base.mjs';
for (const f of formacoes) console.log(f.id.padEnd(14), f.n, 'peças', f.largura / 2, 'x', f.altura / 2, f.camadas, 'camadas', conferir(f).join('; ') || 'ok');
