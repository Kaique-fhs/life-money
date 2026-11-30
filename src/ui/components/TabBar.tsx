export type Tab = 'resumo' | 'vida' | 'banco' | 'investir' | 'eventos';

const ABAS: { id: Tab; icone: string; texto: string }[] = [
  { id: 'resumo', icone: '🏠', texto: 'Resumo' },
  { id: 'vida', icone: '🧭', texto: 'Vida' },
  { id: 'banco', icone: '🏦', texto: 'Banco' },
  { id: 'investir', icone: '📈', texto: 'Investir' },
  { id: 'eventos', icone: '🎲', texto: 'Eventos' },
];

export function TabBar({ tab, onChange }: { tab: Tab; onChange(t: Tab): void }) {
  return (
    <nav className="tabbar" aria-label="Navegação">
      {ABAS.map(a => (
        <button
          key={a.id}
          type="button"
          aria-current={tab === a.id ? 'page' : undefined}
          onClick={() => onChange(a.id)}
        >
          <span className="tab-icone">{a.icone}</span>
          {' '}
          <span className="tab-texto">{a.texto}</span>
        </button>
      ))}
    </nav>
  );
}
