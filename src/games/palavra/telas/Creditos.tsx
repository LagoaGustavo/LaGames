/**
 * Os créditos das palavras e da letra (design 9.4) e, ao tocar, as licenças inteiras. Elas vêm num arquivo
 * à parte do app, baixado só aqui e guardado com o resto: abrem sem internet.
 */
import { useEffect, useState } from 'react';
import { Icone } from '../componentes/Icone';
import { Topo } from '../componentes/Topo';
import { trechosDe, type Trecho } from '../licencas';
import { CREDITO_DAS_PALAVRAS } from '../textos';

export function Creditos({ coberta, voltar, lerLicencas }: { coberta: boolean; voltar: () => void; lerLicencas: () => void }) {
  const [antes, depois] = CREDITO_DAS_PALAVRAS;
  return (
    <main className="pl-dentro pl-sobre" inert={coberta}>
      <Topo titulo="Créditos" voltar={voltar} />
      <div className="pl-tela">
        <p>
          <b>Palavras:</b> {antes}
          {/* As listas, os critérios e o programa que as gera: a licença pede que quem recebe o app chegue neles. */}
          {__REPOSITORIO__ && (
            <>
              :{' '}
              <a href={`${__REPOSITORIO__}/tree/main/ferramentas/palavra`} target="_blank" rel="noreferrer">
                {__REPOSITORIO__.replace('https://', '')}
              </a>
            </>
          )}
          {depois}
        </p>
        <p>
          <b>Letra:</b> Nunito (OFL).
        </p>
        <button type="button" className="pl-cartao pl-seta" onClick={lerLicencas}>
          Ler as licenças
          <Icone nome="vai" />
        </button>
      </div>
    </main>
  );
}

export function Licencas({ voltar }: { voltar: () => void }) {
  const [trechos, setTrechos] = useState<readonly Trecho[] | 'falhou' | null>(null);
  useEffect(() => {
    let saiu = false;
    import('../../../../ferramentas/palavra/CREDITOS.md?raw').then(
      (md) => void (saiu || setTrechos(trechosDe(md.default))),
      () => void (saiu || setTrechos('falhou')),
    );
    return () => void (saiu = true);
  }, []);
  return (
    <main className="pl-dentro pl-sobre">
      <Topo titulo="Licenças" voltar={voltar} />
      <div className="pl-tela pl-leitura">
        {trechos === 'falhou' ? (
          <p>Não deu para abrir agora. Feche o jogo, abra de novo e tente outra vez.</p>
        ) : (
          trechos?.map(({ titulo, texto }, i) => (titulo ? <h2 key={i}>{texto}</h2> : <p key={i}>{texto}</p>))
        )}
      </div>
    </main>
  );
}
