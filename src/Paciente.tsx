import { CalendarCheck, CalendarX, Check, MapPin, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Banco } from './base/banco'
import { Botao, IconeZap, avisarErro } from './base/nucleo'
import { hora, zap } from './base/util'
/** O que o paciente abre pelo WhatsApp. Sem login e sem dizer qual é o procedimento: dado de saúde não anda em link. */
export function PaginaPaciente({ banco, tipo, token }: { banco: Banco; tipo: string; token: string }) {
  const of = tipo === 'oferta', [d, s] = useState<any>(undefined), [certeza, sc] = useState(false)
  useEffect(() => { banco.chamar(of ? 'ver_oferta' : 'ver_consulta', { t: token }).then(s).catch(e => { avisarErro(e); s(null) }) }, [token])
  if (d === undefined) return <p className="ac-esp">Abrindo…</p>
  if (!d) return <main className="pac"><h1>Não achamos esse link</h1><p>Confira se ele veio inteiro ou fale com a clínica.</p></main>
  const x = new Date(d.inicio), quando = x.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }), ir = (v: boolean) => banco.chamar(of ? 'responder_oferta' : 'responder_consulta', of ? { t: token, quero: v } : { t: token, vai: v }).then(r => { s(r); sc(false) })
  const T: Record<string, [string, string]> = of ? { enviada: [`${d.nome}, abriu um horário`, 'Mais gente recebeu. Fica com quem confirmar primeiro.'], aceita: ['O horário é seu', 'Esperamos você. Chegue 10 minutos antes.'], recusada: ['Tudo bem, fica pra próxima', 'Você continua na lista de espera.'], perdida: ['Esse horário já foi', 'Outra pessoa confirmou antes. Você continua na lista e avisamos no próximo.'] }
    : { marcada: [`${d.nome}, você vem?`, 'Sua resposta ajuda a clínica a não deixar ninguém esperando.'], confirmada: ['Presença confirmada', 'Esperamos você. Chegue 10 minutos antes.'], cancelada: ['Consulta cancelada', 'Obrigado por avisar. Pra marcar outro dia, chame a clínica.'] }
  const [t, sub] = T[d.situacao] ?? ['Sua consulta', ''], pode = of ? d.situacao === 'enviada' : ['marcada', 'confirmada'].includes(d.situacao) && !d.passou, some = ['cancelada', 'recusada', 'perdida'].includes(d.situacao)
  return <main className="pac"><p className="pac-c">{d.clinica}</p><h1>{t}</h1><p>{sub}</p><div className={'pac-q' + (some ? ' some' : '')}>{some ? <CalendarX size={28} /> : <CalendarCheck size={28} />}<div><strong>{hora(d.inicio)}</strong><span>{quando}</span><span>com {d.profissional}</span></div></div>
    {pode && (certeza ? <div className="pac-b"><p><b>Cancelar mesmo?</b> O horário vai pra outra pessoa.</p><Botao className="b d2" acao={() => ir(false)}>Sim, cancelar</Botao><button className="b" onClick={() => sc(false)}>Voltar</button></div> : <div className="pac-b">{d.situacao !== 'confirmada' && <Botao className="b p" acao={() => ir(true)}><Check />{of ? 'Quero esse horário' : 'Vou, pode confirmar'}</Botao>}{of ? <Botao className="b d" acao={() => ir(false)}><X />Não posso</Botao> : <button className="b d" onClick={() => sc(true)}><X />Não vou conseguir</button>}</div>)}
    <footer>{d.endereco && <a href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(d.endereco)} target="_blank" rel="noreferrer"><MapPin size={18} />{d.endereco}</a>}{d.telefone && <a href={zap(d.telefone, 'Oi! É sobre o meu horário.')} target="_blank" rel="noreferrer"><IconeZap />{d.telefone}</a>}{banco.demo && <button className="ac-link" onClick={() => { location.hash = 'inicio' }}>Voltar ao sistema</button>}</footer></main>
}
