import { createContext, useContext, useState, type ReactNode } from 'react';
import { formatBRL } from '../../../engine/money';
import { cardAvailable } from '../../../engine/bank';
import type { PayMethod } from '../../../engine/types';
import { useGame } from '../../GameContext';

type Ctx = { forma: PayMethod; setForma: (f: PayMethod) => void };
const FormaCtx = createContext<Ctx>({ forma: 'conta', setForma: () => {} });

export function FormaPagamentoProvider({ children }: { children: ReactNode }) {
  const [forma, setForma] = useState<PayMethod>('conta');
  return <FormaCtx.Provider value={{ forma, setForma }}>{children}</FormaCtx.Provider>;
}

// oxlint-disable-next-line react/only-export-components -- o brief manda o hook junto do provider
export function useFormaPagamento(): Ctx {
  return useContext(FormaCtx);
}

export function EscolhaPagamento() {
  const { state } = useGame();
  const { forma, setForma } = useFormaPagamento();
  if (!state) return null;
  return (
    <div className="escolha-pagamento">
      <div>
        <button type="button" className="btn" aria-pressed={forma === 'conta'} onClick={() => setForma('conta')}>Pagar com conta</button>
        <button type="button" className="btn" aria-pressed={forma === 'cartao'} onClick={() => setForma('cartao')}>Pagar com cartão</button>
      </div>
      <p>{`Cartão disponível: ${formatBRL(cardAvailable(state))}`}</p>
    </div>
  );
}
