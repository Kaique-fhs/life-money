import {
  CURSINHO_CUSTO, CURSOS, ENEM_DESVIO, ENEM_GANHO_PREPARO, ENEM_MEDIA, ENEM_PREPARO_MAX, SISU_CORTE,
  SISU_DEVOLUCAO_INTEGRAL, SISU_DEVOLUCAO_MEIO, SISU_VARIACAO,
} from '../config/careers';
import { pay, playerWorkIncome, type Result } from './bank';
import { courseName } from './careers';
import { formatBRL } from './money';
import { rngFrom, type Rng } from './rng';
import { price } from './state';
import type { CursoSisu, GameState, PayMethod } from './types';

const fail = (error: string): Result => ({ ok: false, error });
const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

export const notaMediaEsperada = (preparo: number): number => ENEM_MEDIA + ENEM_GANHO_PREPARO * Math.min(preparo, ENEM_PREPARO_MAX);

// Soma de 12 uniformes menos 6 aproxima uma normal padrão.
export function sortearNota(preparo: number, rng: Rng): number {
  let z = -6;
  for (let i = 0; i < 12; i++) z += rng.uniform(0, 1);
  return clamp(Math.round(notaMediaEsperada(preparo) + ENEM_DESVIO * z), 0, 1000);
}

export const chanceSisu = (nota: number, curso: CursoSisu): number =>
  clamp((nota - (SISU_CORTE[curso] - SISU_VARIACAO)) / (2 * SISU_VARIACAO), 0, 1);

export function resolveEnem(s: GameState, rng: Rng): { state: GameState; nota: number | null } {
  const enem = s.career.enem;
  if (!enem.inscrito) return { state: s, nota: null };
  const preparo = Math.min(enem.preparo + (enem.inscrito.cursinho ? 1 : 0), ENEM_PREPARO_MAX);
  const nota = sortearNota(preparo, rng);
  const novo = { ...enem, inscrito: null, preparo, ultimaNota: nota, melhorNota: Math.max(enem.melhorNota ?? 0, nota) };
  return { state: { ...s, career: { ...s.career, enem: novo } }, nota };
}

export function takeEnem(s: GameState, cursinho: boolean, method?: PayMethod): Result {
  if (s.career.study !== null || s.career.pendingStudy !== null) return fail('Você já tem um curso em andamento.');
  if (s.career.enem.inscrito) return fail('Você já está inscrito no ENEM deste ano.');
  const career = { ...s.career, enem: { ...s.career.enem, inscrito: { cursinho } } };
  if (!cursinho) return { ok: true, state: { ...s, career } };
  return pay(s, 'Cursinho', price(CURSINHO_CUSTO, s), method ?? 'conta', { career });
}

export function applySisu(s: GameState, primeira: CursoSisu, segunda: CursoSisu | null, partTime: boolean): Result {
  if (s.career.study !== null || s.career.pendingStudy !== null) return fail('Você já tem um curso em andamento.');
  const nota = s.career.enem.ultimaNota;
  if (nota === null) return fail('Faça o ENEM para ter uma nota.');
  if (primeira === segunda) return fail('Escolha cursos diferentes.');
  if (s.career.enem.sisuNoAno) return fail('Você já se inscreveu no SiSU este ano.');

  const rng = rngFrom(s.rngState);
  const opcoes = [primeira, ...(segunda ? [segunda] : [])];
  const cortes = opcoes.map((c) => rng.uniform(SISU_CORTE[c] - SISU_VARIACAO, SISU_CORTE[c] + SISU_VARIACAO));
  const i = cortes.findIndex((corte) => nota >= corte);
  const enem = { ...s.career.enem, sisuNoAno: true };
  if (i < 0) {
    return {
      ok: true,
      state: {
        ...s, rngState: rng.state(), career: { ...s.career, enem },
        log: [...s.log, { age: s.age, text: `SiSU: não passou (nota ${nota}).` }],
      },
    };
  }
  const curso = opcoes[i];
  const config = CURSOS[curso];
  const meio = partTime && config.anosMeioPeriodo !== null;
  const study = {
    courseId: curso, mode: 'publica' as const, fies: false, partTime: meio, yearsDone: 0, yearsTotal: meio ? config.anosMeioPeriodo! : config.anos,
  };
  const job = s.career.job === 'none' ? 'none' as const : meio ? 'part' as const : 'none' as const;
  // O salário do ano já foi recebido inteiro: ao deixar o emprego no meio do ano, devolve parte dele.
  const fracao = s.career.job === 'none' ? 0 : job === 'none' ? SISU_DEVOLUCAO_INTEGRAL : s.career.job === 'full' ? SISU_DEVOLUCAO_MEIO : 0;
  const devolvido = Math.round(playerWorkIncome(s) * fracao);
  const texto = `SiSU: aprovado em ${courseName(curso)} (nota ${nota}, corte ${Math.round(cortes[i])}).`
    + (devolvido > 0 ? ` Você deixa o emprego no meio do ano e devolve ${formatBRL(devolvido)} do salário.` : '');
  return {
    ok: true,
    state: {
      ...s, rngState: rng.state(), career: { ...s.career, enem, study, job },
      cash: s.cash - devolvido,
      currentYear: devolvido > 0 ? [...s.currentYear, { label: 'Salário devolvido (entrou na faculdade)', amount: -devolvido }] : s.currentYear,
      log: [...s.log, { age: s.age, text: texto }],
    },
  };
}
