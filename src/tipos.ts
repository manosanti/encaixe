import type { Membro } from './base/nucleo'
import { dia } from './base/util'
export interface Prof { id: string; empresa_id: string; membro_id: string | null; nome: string; especialidade: string; cor: number; horarios: Record<string, [string, string][]>; ativo: boolean }
export interface Proc { id: string; nome: string; minutos: number; valor: number; ativo: boolean }
export interface Paciente { id: string; nome: string; telefone: string; obs: string; criado_em: string }
export type Sit = 'marcada' | 'confirmada' | 'chegou' | 'atendendo' | 'concluida' | 'faltou' | 'cancelada'
export interface Consulta { id: string; empresa_id: string; profissional_id: string; paciente_id: string; procedimento_id: string; inicio: string; fim: string; situacao: Sit; da_espera: boolean; avisada_em: string | null; token: string; criado_em: string }
export interface Bloqueio { id: string; profissional_id: string; inicio: string; fim: string; motivo: string }
export interface Espera { id: string; paciente_id: string; procedimento_id: string; periodo: 'q' | 'm' | 't'; profissional_id: string | null; ativo: boolean; criado_em: string }
export interface Oferta { id: string; espera_id: string; profissional_id: string; inicio: string; fim: string; situacao: 'enviada' | 'aceita' | 'recusada' | 'perdida'; token: string; criado_em: string }
export type D = { enc_profissionais: Prof[]; enc_procedimentos: Proc[]; enc_pacientes: Paciente[]; enc_consultas: Consulta[]; enc_bloqueios: Bloqueio[]; enc_espera: Espera[]; enc_ofertas: Oferta[]; membros: Membro[] }
export interface Vaga { prof: string; inicio: number; fim: number }
export const SIT: Record<Sit, string> = { marcada: 'A confirmar', confirmada: 'Confirmada', chegou: 'Na recepção', atendendo: 'Em atendimento', concluida: 'Concluída', faltou: 'Faltou', cancelada: 'Cancelada' }
export const VIVA: Sit[] = ['marcada', 'confirmada', 'chegou', 'atendendo', 'concluida']
export const PER = { q: 'qualquer horário', m: 'de manhã', t: 'à tarde' }
export const mi = (h: string) => +h.slice(0, 2) * 60 + +h.slice(3), hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
export const minDe = (d: string | number) => { const x = new Date(d); return x.getHours() * 60 + x.getMinutes() }
export const quando = (d: string, m: number) => { const x = new Date(d + 'T00:00'); x.setMinutes(m); return x }
export const turnos = (p: Prof, d: string) => (p.horarios[new Date(d + 'T12:00').getDay()] ?? []).map(([a, b]) => [mi(a), mi(b)] as [number, number])
export const ocupa = (d: D, p: string, dd: string, menos?: string) => [...d.enc_consultas.filter(c => c.profissional_id === p && c.id !== menos && VIVA.includes(c.situacao) && dia(c.inicio) === dd), ...d.enc_bloqueios.filter(b => b.profissional_id === p && dia(b.inicio) === dd)].map(c => [minDe(c.inicio), minDe(c.fim)] as [number, number]).sort((a, b) => a[0] - b[0])
/** Buracos da agenda, já descontando o que passou. */
export function vagas(d: D, p: Prof, dd: string, min = 30): [number, number][] {
  const agora = new Date(), piso = dd < dia(agora) ? 1e9 : dd === dia(agora) ? Math.ceil((agora.getHours() * 60 + agora.getMinutes()) / 15) * 15 : 0, oc = ocupa(d, p.id, dd), r: [number, number][] = []
  for (const [a, b] of turnos(p, dd)) { let x = Math.max(a, piso); for (const [i, f] of oc) { if (f <= x || i >= b) continue; if (i - x >= min) r.push([x, i]); x = Math.max(x, f) } if (b - x >= min) r.push([x, b]) }
  return r
}
export const livre = (d: D, p: Prof, dd: string, a: number, dur: number, menos?: string) => turnos(p, dd).some(([x, y]) => a >= x && a + dur <= y) && !ocupa(d, p.id, dd, menos).some(([i, f]) => a < f && a + dur > i)
/** Por que esta pessoa da espera não cabe na vaga. Vazio = cabe. */
export function naoCabe(e: Espera, pr: Proc | undefined, v: Vaga) { const h = minDe(v.inicio), t = (v.fim - v.inicio) / 6e4; return !pr ? 'procedimento removido' : pr.minutos > t ? `precisa de ${pr.minutos} min` : e.periodo === 'm' && h >= 720 ? 'só pode de manhã' : e.periodo === 't' && h < 720 ? 'só pode à tarde' : e.profissional_id && e.profissional_id !== v.prof ? 'quer outro profissional' : '' }
