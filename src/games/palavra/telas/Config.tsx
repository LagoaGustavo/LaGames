/** [8] Config: cada mudança vale na hora e fica neste aparelho. "Vibração" só aparece onde o aparelho vibra. */
import { Chave, Escolha, EscolhaDoTema } from '../componentes/Controles';
import { Topo } from '../componentes/Topo';
import type { Animacoes, Preferencias } from '../preferencias';
import { temVibracao } from '../som';
import { IGUAL_AO_CELULAR, O_EXIGENTE } from '../textos';

const ANIMACOES: readonly { valor: Animacoes; conteudo: string }[] = [
  { valor: 'sistema', conteudo: IGUAL_AO_CELULAR },
  { valor: 'completas', conteudo: 'Completas' },
  { valor: 'reduzidas', conteudo: 'Reduzidas' },
];

export function Config({ preferencias: p, mudar, voltar }: { preferencias: Preferencias; mudar: (novas: Partial<Preferencias>) => void; voltar: () => void }) {
  return (
    <main className="pl-dentro pl-sobre">
      <Topo titulo="Config" voltar={voltar} />
      <div className="pl-tela">
        <h2 className="pl-rotulo">Tema</h2>
        <EscolhaDoTema valor={p.tema} aoMudar={(tema) => mudar({ tema })} />
        <div>
          <Chave nome="Som" ligada={p.som} aoMudar={(som) => mudar({ som })} />
          {temVibracao && <Chave nome="Vibração" ligada={p.vibracao} aoMudar={(vibracao) => mudar({ vibracao })} />}
          <Chave nome="Modo exigente" ligada={p.exigente} aoMudar={(exigente) => mudar({ exigente })} />
          <p className="pl-miudo">{O_EXIGENTE}</p>
        </div>
        <h2 className="pl-rotulo">Animações</h2>
        <Escolha nome="Animações" opcoes={ANIMACOES} valor={p.animacoes} aoMudar={(animacoes) => mudar({ animacoes })} />
      </div>
    </main>
  );
}
