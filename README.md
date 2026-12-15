# LaGames

PWA que reúne jogos para jogar com amigos (ou sozinho), num celular ou em vários.
O plano completo, com o porquê de cada decisão, está em [docs/PLANO.md](docs/PLANO.md).

## Rodando

Precisa do [Node.js](https://nodejs.org) (LTS).

```bash
npm install
npm run dev       # desenvolvimento, com recarga automática: http://localhost:5173
npm run previa    # build + Worker local, igual à Cloudflare: http://localhost:8787
```

| Comando | O que faz |
|---|---|
| `npm run checar` | Checa os tipos do app e do Worker |
| `npm run build` | Checa e gera o app em `dist/` |
| `npm run deploy` | Build + publica na Cloudflare (precisa de `npx wrangler login` uma vez) |
| `npm run icones` | Regera os ícones do PWA a partir de `public/icone.svg` |
| `npm run tipos-worker` | Regera `worker-configuration.d.ts` após mudar o `wrangler.jsonc` |

## Estrutura

```
src/
  core/      contrato de jogo, catálogo, rotas (não sabe nada de jogo específico)
  shell/     telas do LaGames: catálogo, entrar em sala, abrir jogo
  games/     um jogo por pasta
worker/      Cloudflare Worker: /api/* (salas online a partir da Fase 1)
public/      ícones do PWA
docs/        plano e regras dos jogos
```

## Adicionando um jogo

1. Crie `src/games/<id>/manifest.ts`. O catálogo encontra sozinho:

   ```ts
   import { definirJogo } from '../../core/jogo';

   export default definirJogo({
     id: 'meu-jogo',              // igual ao nome da pasta
     nome: 'Meu Jogo',
     emoji: '🎲',
     descricao: 'Uma frase sobre o jogo.',
     jogadores: { min: 2, max: 6 },
     modos: { 'um-aparelho': 'Como fica em um celular.' },
     carregar: () => import('./jogo'),   // sem isso, aparece como "Em breve"
   });
   ```

2. Crie `src/games/<id>/jogo.tsx` exportando o jogo como `default`. Em React:

   ```tsx
   import { comReact } from '../../core/react';
   import type { Kit } from '../../core/jogo';

   function MeuJogo({ kit }: { kit: Kit }) {
     return <button onClick={kit.sair}>Sair</button>;
   }

   export default comReact(MeuJogo);
   ```

   Sem React (canvas, outro framework...), implemente o contrato direto:

   ```ts
   import type { ModuloDoJogo } from '../../core/jogo';

   export default {
     montar(espaco, kit) {
       espaco.textContent = `Jogando em: ${kit.modo}`;
       return () => { espaco.textContent = ''; };  // desfaz tudo ao sair
     },
   } satisfies ModuloDoJogo;
   ```
