# LaGames

PWA que reúne jogos para jogar com amigos (ou sozinho), num celular ou em vários.
O plano completo, com o porquê de cada decisão, está em [docs/PLANO.md](docs/PLANO.md).

## Rodando

Precisa do [Node.js](https://nodejs.org) (LTS).

```bash
npm install
npm run previa    # build + Worker local, igual à Cloudflare: http://localhost:8787
```

Para desenvolver com recarga automática, rode os dois juntos (dois terminais):

```bash
npm run dev:worker   # o Worker local (salas online), porta 8787
npm run dev          # o app, http://localhost:5173 (repassa /api para o Worker)
```

| Comando | O que faz |
|---|---|
| `npm test` | Testes da lógica pura (motor das salas, regras dos jogos) |
| `npm run cobertura` | Os mesmos testes, exigindo 100% de cobertura nos motores |
| `npm run checar` | Checa os tipos do app e do Worker |
| `npm run build` | Checa, testa e gera o app em `dist/` |
| `npm run deploy` | Build + publica na Cloudflare (precisa de `npx wrangler login` uma vez) |
| `npm run icones` | Regera os ícones do PWA a partir de `public/icone.svg` |
| `npm run tipos-worker` | Regera `worker-configuration.d.ts` após mudar o `wrangler.jsonc` |
| `npm run palavra:dia` | Gera as palavras do Letras a partir do calendário (roda sozinho antes dos outros) |
| `npm run palavra:trava` | Confere o calendário do Letras (roda sozinho no deploy) |

**O calendário do Letras é segredo:** a palavra do dia não pode estar num repositório público, então ele fica só no disco de quem
publica, em `ferramentas/palavra/privado/`. Sem ele, dá para jogar e testar com um de exemplo, e o deploy é recusado. As listas de
palavras têm licença própria: [CREDITOS.md](ferramentas/palavra/CREDITOS.md). As da Ciranda também: [CREDITOS.md](ferramentas/cruzadinha/CREDITOS.md).

## Estrutura

```
src/
  core/      contrato de jogo, catálogo, rotas, atualização (não sabe nada de jogo específico)
    sala/    contrato e motor das salas online (roda no celular e no servidor)
  net/       conexão com as salas: WebSocket, identidade, API
  shell/     telas do LaGames: catálogo, entrar em sala, abrir jogo, sala
  games/     um jogo por pasta
worker/      Cloudflare Worker: /api/* e o Durable Object de cada sala
ferramentas/ programas que rodam no computador, como o das listas de palavras do Letras
public/      ícones do PWA
docs/        plano, desenhos técnicos e regras dos jogos
```

Desenho das salas online: [docs/fase-1-salas.md](docs/fase-1-salas.md).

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

### Jogo com vários celulares

Exemplo completo: o Mural, em `src/games/mural/`.

1. No manifest, declare o modo `'varios-aparelhos'`.
2. Escreva as regras em `src/games/<id>/regras.ts`, funções puras que rodam no servidor:

   ```ts
   import { AcaoInvalida, definirRegras } from '../../core/sala/contrato';

   export const regrasDoMeuJogo = definirRegras<Estado, Acao, Visao>({
     inicial: () => ({ ... }),
     lerAcao: (entrada) => { /* valide o que veio da rede; lance AcaoInvalida */ },
     aplicar: (estado, acao, ctx) => { /* novo estado; lance AcaoInvalida para recusar */ },
     visao: (estado, para) => { /* só o que o jogador `para` pode ver */ },
   });
   ```

3. Registre as regras no servidor, com uma linha em `worker/jogos.ts`.
4. No jogo, use `kit.sala`: `useSala(kit.sala)` dá o estado atual (jogadores, visão,
   conexão) e `kit.sala.enviar(acao)` manda uma ação.
5. Mudou o formato das ações ou da visão de um jogo já publicado? Aumente `PROTOCOLO` em
   `src/core/sala/contrato.ts`: celulares antigos se atualizam e salas antigas são encerradas.
