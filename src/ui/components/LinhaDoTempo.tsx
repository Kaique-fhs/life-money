// Diário em linha do tempo: a idade numa etiqueta à esquerda, o fato ao lado.
// A etiqueta só aparece quando a idade muda, para o olho achar os anos rápido.
export function LinhaDoTempo({ itens, rotulo }: { itens: { age: number; text: string }[]; rotulo: string }) {
  return (
    <ol className="linha-tempo" aria-label={rotulo}>
      {itens.map((e, i) => {
        const novoAno = i === 0 || itens[i - 1].age !== e.age;
        return (
          <li key={i} className={novoAno ? 'novo-ano' : undefined}>
            <span className={novoAno ? 'idade' : 'idade repete'}>{`${e.age} anos`}</span>
            <span className="texto">{e.text}</span>
          </li>
        );
      })}
    </ol>
  );
}
