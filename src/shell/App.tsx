import { useRota } from '../core/rotas';
import { AbrirJogo } from './AbrirJogo';
import { Catalogo } from './Catalogo';
import { EntrarEmSala } from './EntrarEmSala';

export function App() {
  const rota = useRota();

  switch (rota.tela) {
    case 'catalogo':
      return <Catalogo />;
    case 'entrar':
      return <EntrarEmSala />;
    case 'jogo':
      // A `key` garante um começo limpo ao trocar de jogo ou de modo.
      return <AbrirJogo key={`${rota.id}/${rota.modo ?? ''}`} id={rota.id} modo={rota.modo} />;
  }
}
