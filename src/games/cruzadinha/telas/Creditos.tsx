/** Os créditos e, ao tocar, as licenças inteiras: um arquivo à parte, baixado só aqui e guardado com o app. */
import { useEffect, useState } from 'react';
import { Icone, Pagina } from '../componentes/Comuns';
import { trechosDe, type Trecho } from '../licencas';
import { CREDITO_DAS_PALAVRAS } from '../textos';

export function Creditos({ lerLicencas, voltar }: { lerLicencas: () => void; voltar: () => void }) {
  const [antes, depois] = CREDITO_DAS_PALAVRAS;
  return (
    <Pagina titulo="Créditos" voltar={voltar} classe="cz-leitura">
      <p>
        <b>Palavras:</b> {antes}
        {/* A licença pede que quem recebe o app chegue na lista e no programa que a gera. */}
        {__REPOSITORIO__ && (
          <>
            :{' '}
            <a href={`${__REPOSITORIO__}/tree/main/ferramentas/cruzadinha`} target="_blank" rel="noreferrer">
              {__REPOSITORIO__.replace('https://', '')}
            </a>
          </>
        )}
        {depois}
      </p>
      <p>
        <b>Letra:</b> Nunito (OFL).
      </p>
      <button type="button" className="cz-cartao" onClick={lerLicencas}>
        <strong>Ler as licenças</strong>
        <Icone nome="avancar" />
      </button>
    </Pagina>
  );
}

export function Licencas({ voltar }: { voltar: () => void }) {
  const [trechos, setTrechos] = useState<readonly Trecho[] | 'falhou' | null>(null);
  useEffect(() => {
    let saiu = false;
    import('../../../../ferramentas/cruzadinha/CREDITOS.md?raw').then(
      (md) => void (saiu || setTrechos(trechosDe(md.default))),
      () => void (saiu || setTrechos('falhou')),
    );
    return () => void (saiu = true);
  }, []);
  return (
    <Pagina titulo="Licenças" voltar={voltar} classe="cz-leitura">
      {trechos === 'falhou' ? (
        <p>Não deu para abrir agora. Feche o jogo, abra de novo e tente outra vez.</p>
      ) : (
        trechos?.map(({ titulo, texto }, i) => (titulo ? <h2 key={i}>{texto}</h2> : <p key={i}>{texto}</p>))
      )}
    </Pagina>
  );
}
