import { describe, expect, it } from 'vitest';
import { brl, compound } from './money';
import { netWorth, newGame } from './state';
import { applyAction } from './actions';
import { comRenda } from './testFixtures';
import type { GameState, Study } from './types';
import { annualDebtPayments, creditLimit, endYear, openYear, startGame } from './year';

describe('ciclo do ano', () => {
  it('aos 18 o jovem aprendiz passa a tempo integral e o aviso entra no registro', () => {
    const base = startGame('A', 'x', 1);
    const s = endYear({ ...base, career: { ...base.career, current: 'professor', job: 'part' } });
    expect(s.age).toBe(18);
    expect(s.career.job).toBe('full');
    const aviso = 'Você fez 18 anos: seu emprego passou a tempo integral.';
    expect(s.lastReport!.events).toContain(aviso);
    expect(s.log.find((l) => l.text === aviso)?.age).toBe(18);
  });
  it('aos 18, quem estuda em meio período continua com emprego de meio período, sem o aviso', () => {
    const base = startGame('A', 'x', 1);
    const study: Study = { courseId: 'licenciatura', mode: 'particular', fies: false, partTime: true, yearsDone: 0, yearsTotal: 4 };
    const s = endYear({ ...base, career: { ...base.career, current: 'professor', job: 'part', study } });
    expect(s.career.job).toBe('part');
    expect(s.log.map((l) => l.text)).not.toContain('Você fez 18 anos: seu emprego passou a tempo integral.');
  });
  it('primeiro ano aos 17 sem renda não gera dívida', () => {
    const s = startGame('Ana', '👩', 99);
    expect(s.cash).toBe(0);
    expect(s.currentYear).toEqual([]);
    expect(endYear(s).gameOver).toBeNull();
  });
  it('fechamento cobra o ano inteiro só das assinaturas ligadas, e a abertura não cobra de novo (ADR-003)', () => {
    const base = { ...startGame('A', 'x', 1), cash: brl(100000) };
    const s = { ...base, subscriptions: { ...base.subscriptions, academia: true } };
    const r = endYear(s);
    const linhas = r.lastReport!.money.filter((l) => l.label.startsWith('Assinatura'));
    expect(linhas).toEqual([{ label: 'Assinatura: Academia', amount: -120000 }]);
    expect(r.currentYear.filter((l) => l.label.startsWith('Assinatura'))).toEqual([]);
  });
  it('fim do ano avança idade e gera relatório', () => {
    const s = endYear({ ...startGame('Ana', '👩', 99), cash: brl(10000) });
    expect(s.age).toBe(18); expect(s.year).toBe(2);
    expect(s.lastReport!.age).toBe(17);
    expect(s.lastReport!.happiness).toContainEqual({ label: 'Sem lazer no ano', delta: -5 });
    // O IPCA do ano 2 vem do sorteio da economia (Plano 3), não mais do IPCA fixo de 4,5%.
    expect(s.priceIndex).toBeCloseTo(1 + s.economy.current.ipca);
  });
  it('o IPCA do ano corrige o índice de preços na abertura', () => {
    const next = endYear(startGame('A', 'x', 1));
    expect(next.priceIndex).toBeCloseTo(1 + next.economy.current.ipca);
  });
  it('o fluxo principal de rng consome o mesmo que antes no fim do ano', () => {
    // Valor capturado no HEAD 2162248, antes da economia variável. Recapturado na Task 2 do plano ENEM/SiSU: o jogo começa aos 17 e o sorteio de
    // encontro (família) só roda dos 18 em diante (IDADE_CONHECER), então o ano de 17 anos deixa de consumir o rng principal dele.
    const RNG_ESPERADO = 2399460287;
    expect(endYear(startGame('A', 'x', 1)).rngState).toBe(RNG_ESPERADO);
  });
  it('o rng principal até bankEvents consome o mesmo de antes (sem encontro possível)', () => {
    // Valor capturado no HEAD f361179 (antes dos eventos de família): idade 70 está fora da idade de conhecer alguém e sem parceiro.
    expect(endYear({ ...startGame('A', 'x', 1), age: 70 }).rngState).toBe(3663131627);
  });
  it('conta negativa dentro de limite zero leva à falência sem bens', () => {
    const s = endYear({ ...startGame('Ana', '👩', 99), cash: -brl(1000) });
    expect(s.gameOver).toEqual({ reason: 'falencia', age: 17 });
    expect(s.log[s.log.length - 1].text).toBe('Fim: falência aos 17 anos.');
  });
  it('venda forçada do carro evita falência', () => {
    const base = startGame('Ana', '👩', 99);
    const s = endYear({ ...base, cash: -brl(10000), car: { tier: 'popular', value: 7500000 } });
    expect(s.gameOver).toBeNull(); expect(s.car).toBeNull();
    expect(s.lastReport!.money).toContainEqual({ label: 'Venda forçada: carro', amount: 7500000 });
  });
  it('endYear com garantia: o limite inclui 70% da garantia e nada é vendido', () => {
    // Conta -R$ 3.000: com os juros do cheque (8% ao mês, ano composto) fica perto de -R$ 7.600, acima do limite
    // de R$ 2.500 e abaixo de R$ 9.500 (2.500 + 70% da garantia). Sem a garantia, venderia.
    const s = endYear({
      ...comRenda(-brl(3000)),
      investments: { cdb: { value: brl(10000), cost: brl(10000), pledged: true } },
      car: { tier: 'popular', value: 7500000 },
    });
    expect(s.gameOver).toBeNull();
    expect(s.car).not.toBeNull();
    expect(s.lastReport!.money.some((l) => l.label.startsWith('Venda forçada'))).toBe(false);
  });
  it('dois anos seguidos de esgotamento encerram o jogo', () => {
    const s = endYear({ ...startGame('Ana', '👩', 99), cash: brl(10000), happiness: 40, burnoutStreak: 1 });
    expect(s.gameOver?.reason).toBe('esgotamento');
  });
  it('primeiro ano de esgotamento aplica penalidade e segue o jogo', () => {
    const s = endYear({ ...startGame('Ana', '👩', 99), cash: brl(10000), happiness: 40 });
    expect(s.gameOver).toBeNull();
    expect(s.burnoutStreak).toBe(1);
    expect(s.burnoutPenalty).toBe(true);
    expect(s.lastReport!.events).toContain('Esgotamento: afastado do trabalho, salário −30% no próximo ano.');
  });
  it('morte por saúde 0', () => {
    const s = endYear({ ...startGame('Ana', '👩', 99), cash: brl(100000), health: 1 });
    expect(s.gameOver).toEqual({ reason: 'morte', age: 17 });
  });
  it('endYear é idempotente após gameOver', () => {
    const over = { ...startGame('A', 'x', 1), gameOver: { reason: 'morte', age: 80 } } as GameState;
    expect(endYear(over)).toBe(over);
  });
  it('endYear não muta o estado de entrada', () => {
    const base = { ...startGame('A', 'x', 5), cash: brl(5000) };
    const snap = JSON.stringify(base);
    endYear(base);
    expect(JSON.stringify(base)).toBe(snap);
  });
  it('mesma semente, mesmo resultado', () => {
    const a = endYear({ ...startGame('A', 'x', 5), cash: brl(5000) });
    const b = endYear({ ...startGame('A', 'x', 5), cash: brl(5000) });
    expect(a).toEqual(b);
  });
  it('creditLimit é metade da renda líquida do ano dividida por 12; sem renda é 0', () => {
    const base = startGame('Ana', '👩', 99);
    expect(creditLimit(base)).toBe(0);
    const comRenda = { ...base, currentYear: [{ label: 'Salário líquido (CLT)', amount: brl(60000) }] };
    expect(creditLimit(comRenda)).toBe(brl(2500));
  });
  it('juros do cheque especial são lançados sobre a conta negativa', () => {
    const s = endYear({ ...startGame('Ana', '👩', 99), cash: -brl(1000) });
    const esperado = -Math.round(brl(1000) * compound(0.08, 12));
    expect(s.lastReport!.money).toContainEqual({ label: 'Juros do cheque especial', amount: esperado });
  });
  it('venda forçada da casa a 80% vira aluguel econômico e evita a falência', () => {
    const base = startGame('Ana', '👩', 99);
    const valor = brl(300000);
    const s = endYear({ ...base, cash: -brl(10000), housing: { kind: 'propria', tier: 'economica', value: valor, cost: valor } });
    expect(s.lastReport!.money).toContainEqual({ label: 'Venda forçada: casa', amount: Math.round(Math.round(valor * (1 + 0.045 - 0.01)) * 0.8) }); // a casa valoriza no marketClose, que roda antes
    expect(s.housing).toEqual({ kind: 'aluguel', tier: 'economica' });
    expect(s.gameOver).toBeNull();
  });
  it('com investimento, o extrato tem dividendos e o rng principal não muda', () => {
    const base = startGame('Ana', '👩', 99);
    const com = endYear({ ...base, investments: { aurora: { value: brl(10000), cost: brl(10000), pledged: false } } });
    expect(com.lastReport!.money.some((l) => l.label === 'Dividendos de ações' && l.amount > 0)).toBe(true);
    expect(com.rngState).toBe(endYear(base).rngState);
  });
  it('peakNetWorth sobe com o patrimônio e nunca desce', () => {
    const base = startGame('Ana', '👩', 99);
    expect(endYear({ ...base, cash: brl(50000) }).peakNetWorth).toBe(brl(50000));
    expect(endYear({ ...base, cash: brl(50000), peakNetWorth: brl(900000) }).peakNetWorth).toBe(brl(900000));
  });
  it('FIES entra na carência e não sai da conta', () => {
    const study = { courseId: 'computacao', mode: 'particular', fies: true, partTime: false, yearsDone: 0, yearsTotal: 4 } as const;
    // events.rngState 2: semente sem nenhum imprevisto no ano 2 (a sem imprevisto mantém o saldo em 0).
    const base = newGame('A', 'x', 1);
    const s = openYear({ ...base, year: 2, events: { ...base.events, rngState: 2 }, career: { ...base.career, study } } as GameState);
    expect(s.debts[0]).toMatchObject({ kind: 'fies', carencia: true, principal: Math.round(150000 * 12 * 1.045) });
    expect(s.cash).toBe(0);
  });
  it('parcela da dívida abate o principal pelos juros do ano', () => {
    const debt = { id: 'fies', kind: 'fies', label: 'FIES', principal: 1000000, annualRate: 0.1, yearsLeft: 3, annualPayment: 400000, carencia: false, system: 'price' } as const;
    const s = openYear({ ...newGame('A', 'x', 1), year: 2, cash: brl(10000), debts: [debt] });
    expect(s.currentYear).toContainEqual({ label: 'Parcela: FIES', amount: -400000 });
    expect(s.debts[0]).toMatchObject({ principal: 1000000 - (400000 - 100000), yearsLeft: 2 });
    expect(annualDebtPayments(s)).toBe(400000);
  });
  it('dívida quitada é removida', () => {
    const debt = { id: 'fies', kind: 'fies', label: 'FIES', principal: 400000, annualRate: 0.1, yearsLeft: 1, annualPayment: 440000, carencia: false, system: 'price' } as const;
    const s = openYear({ ...newGame('A', 'x', 1), year: 2, cash: brl(10000), debts: [debt] });
    expect(s.debts).toEqual([]);
  });
  it('FIES sai da carência na formatura', () => {
    const study = { courseId: 'computacao', mode: 'particular', fies: true, partTime: false, yearsDone: 3, yearsTotal: 4 } as const;
    const base = startGame('A', 'x', 1);
    const debt = { id: 'fies', kind: 'fies', label: 'FIES', principal: 2000000, annualRate: 0.034, yearsLeft: 10, annualPayment: 0, carencia: true, system: 'price' } as const;
    const s = endYear({ ...base, cash: brl(100000), career: { ...base.career, study }, debts: [debt] });
    expect(s.career.study).toBeNull();
    expect(s.debts[0].carencia).toBe(false);
    expect(s.debts[0].yearsLeft).toBe(9); // 10 na formatura, -1 na parcela já cobrada na abertura do ano seguinte
    expect(s.debts[0].annualPayment).toBeGreaterThan(0);
  });

  it('endYear paga a fatura e mantém o determinismo', () => {
    const s = { ...startGame('Ana', '👩', 7), cash: brl(10000), bank: { ...startGame('Ana', '👩', 7).bank, cardInvoice: brl(500) } };
    const a = endYear(s);
    expect(a.lastReport?.money).toContainEqual({ label: 'Fatura do cartão', amount: -brl(500) });
    expect(endYear(s)).toEqual(a);
  });
  it('endYear registra inicio, fim, investimentos e marcos no relatório', () => {
    const base = startGame('Ana', '👩', 7);
    const s = { ...base, cash: brl(10000), investments: { cdb: { value: brl(5000), cost: brl(5000), pledged: false } } };
    const r = endYear(s).lastReport!;
    expect(r.inicio).toEqual({ cash: s.cash, netWorth: netWorth(s), happiness: s.happiness, health: s.health });
    expect(r.investimentos).toHaveLength(1);
    expect(r.investimentos![0]).toMatchObject({ id: 'cdb', nome: 'CDB Banco Aurora (FGC)', antes: brl(5000) });
    expect(r.fim).toBeDefined();
    expect(r.marcos).toEqual([]);
  });
  it('fim do relatório espelha o estado após o fechamento (jogo encerrado, sem abertura do ano seguinte)', () => {
    const f = endYear({ ...startGame('Ana', '👩', 99), cash: brl(10000), happiness: 40, burnoutStreak: 1 });
    expect(f.gameOver).not.toBeNull();
    expect(f.lastReport!.fim).toEqual({ cash: f.cash, netWorth: netWorth(f), happiness: f.happiness, health: f.health });
  });
  it('esgotamento e fim de jogo ainda geram o relatório com fim', () => {
    const e = endYear({ ...startGame('Ana', '👩', 99), cash: brl(10000), happiness: 40 });
    expect(e.lastReport!.marcos).toContainEqual({ icone: '😵', texto: 'Esgotamento: salário −30% no próximo ano.', tom: 'ruim', grupo: 'vida' });
    const f = endYear({ ...startGame('Ana', '👩', 99), cash: brl(10000), happiness: 40, burnoutStreak: 1 });
    expect(f.gameOver).not.toBeNull();
    expect(f.lastReport!.fim).toBeDefined();
  });
  it('formatura gera o marco', () => {
    const study = { courseId: 'computacao', mode: 'publica', fies: false, partTime: false, yearsDone: 3, yearsTotal: 4 } as const;
    const base = startGame('A', 'x', 1);
    const r = endYear({ ...base, cash: brl(100000), career: { ...base.career, study } }).lastReport!;
    expect(r.marcos!.map((m) => m.texto)).toContain('Você se formou em Computação!');
  });
  describe('marcos de ações tomadas durante o ano', () => {
    const ok = (s: GameState, a: Parameters<typeof applyAction>[1]): GameState => {
      const r = applyAction(s, a);
      if (!r.ok) throw new Error(r.error);
      return r.state;
    };
    const textos = (s: GameState): string[] => endYear(s).lastReport!.marcos!.map((m) => m.texto);
    const base = (): GameState => ({ ...startGame('Ana', '👩', 7), age: 18, cash: brl(500000) });

    it('o jogo novo já guarda a abertura do ano', () => {
      const s = startGame('Ana', '👩', 7);
      expect(s.aberturaAno).toEqual({ career: s.career, family: s.family });
    });
    it('aceitar namoro e fechar o ano gera o marco de namoro', () => {
      const b = base();
      const s = ok({ ...b, family: { ...b.family, offer: { name: 'Bruno', job: 'analista', monthlyNet: 650000 } } }, { type: 'ACCEPT_DATE' });
      expect(textos(s)).toContain('Você começou a namorar Bruno.');
    });
    it('pedir em casamento e fechar o ano gera o marco de casamento', () => {
      const b = base();
      const namoro = ok({ ...b, family: { ...b.family, offer: { name: 'Bruno', job: 'analista', monthlyNet: 650000 } } }, { type: 'ACCEPT_DATE' });
      const maduro = { ...namoro, family: { ...namoro.family, partner: { ...namoro.family.partner!, yearsTogether: 5 } } };
      const s = ok(maduro, { type: 'PROPOSE', party: 'nenhuma', regime: 'separacao' });
      expect(textos(s)).toContain('Você se casou!');
    });
    it('aceitar emprego e fechar o ano gera o marco de emprego', () => {
      const s = ok(base(), { type: 'TAKE_JOB', career: 'sem_formacao' });
      expect(textos(s).some((x) => x.startsWith('Agora você trabalha como'))).toBe(true);
    });
    it('matrícula no ano gera o marco do curso', () => {
      const s = ok(base(), { type: 'ENROLL_PRIVATE', course: 'computacao', fies: false, partTime: false });
      expect(textos(s).some((x) => x.includes('Computação'))).toBe(true);
    });
    it('save antigo sem aberturaAno cai no diff do fechamento', () => {
      const { aberturaAno: _a, ...antigo } = base();
      expect(endYear(antigo as GameState).lastReport!.marcos).toEqual([]);
    });
  });
});
