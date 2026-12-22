// Roda as migrações num Postgres embutido (PGlite) e tenta quebrar as permissões.
// O que NÃO é testado aqui: o serviço de login do Supabase. Só imito o que ele entrega ao banco (papel + claims).
import { PGlite } from '@electric-sql/pglite'
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist'
import { readFileSync, readdirSync } from 'node:fs'
import { randomUUID as uid } from 'node:crypto'
const db = new PGlite({ extensions: { btree_gist } })
await db.exec(`create role anon nologin; create role authenticated nologin; create schema auth; create table auth.users(id uuid primary key, email text);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims',true)::jsonb->>'sub','')::uuid $$;
 create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
 grant usage on schema auth to anon, authenticated; grant execute on all functions in schema auth to anon, authenticated;
 alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant all on functions to anon, authenticated;`)
const dir = new URL('../supabase/migrations/', import.meta.url)
for (const f of readdirSync(dir).sort()) { try { await db.exec(readFileSync(new URL(f, dir), 'utf8')) } catch (e) { console.error('ERRO em', f, e.message, e.position); process.exit(1) } }

let ok = 0, mal = 0
const como = async (u, q, p = []) => db.transaction(async t => {
  await t.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(u ? { sub: u.id, email: u.email, role: 'authenticated' } : { role: 'anon' })])
  await t.exec(`set local role ${u ? 'authenticated' : 'anon'}`); return (await t.query(q, p)).rows })
const passa = (n, c) => { c ? ok++ : (mal++, console.log('  FALHOU:', n)); if (c) console.log('  ok:', n) }
const barra = async (n, f, trecho) => { try { const r = await f(); passa(n + ' (devia barrar, voltou ' + JSON.stringify(r).slice(0, 80) + ')', false) } catch (e) { passa(n, !trecho || e.message.includes(trecho)); if (trecho && !e.message.includes(trecho)) console.log('   ', e.message) } }
const pessoa = async n => { const u = { id: uid(), email: n + '@teste.com' }; await db.query('insert into auth.users values ($1,$2)', [u.id, u.email]); return u }
const criar = async (u, prod, cfg = {}) => (await como(u, `select criar_empresa($1,'Loja ${prod}','1199','Dono Teste',$2) id`, [prod, JSON.stringify(cfg)]))[0].id
const convidar = async (dono, e, papel, u) => { const [c] = await como(dono, 'insert into convites(empresa_id,papel,nome) values ($1,$2,$2) returning token', [e, papel]); await como(u, 'select aceitar_convite($1,$2)', [c.token, 'Pessoa ' + papel]); return c.token }

console.log('Base'); const [ana, bia, caio, dani, eva] = await Promise.all(['ana', 'bia', 'caio', 'dani', 'eva'].map(pessoa))
const o1 = await criar(ana, 'encaixe', {}), o2 = await criar(bia, 'encaixe')
passa('dono vê só a própria empresa', (await como(ana, 'select id from empresas')).length === 1)
const tk = await convidar(ana, o1, 'recepcao', caio); await convidar(ana, o1, 'dentista', dani); await convidar(ana, o1, 'recepcao', eva)
await barra('convite não serve duas vezes', () => como(bia, 'select aceitar_convite($1,$2)', [tk, 'Bia Intrusa']), 'não vale mais')
await barra('cargo que não existe', () => como(ana, `insert into convites(empresa_id,papel) values ($1,'tecnico')`, [o1]), 'não existe')
passa('recepção não vira dono sozinho', (await como(caio, `update membros set papel='dono' where usuario_id=$1 returning id`, [caio.id])).length === 0)
await barra('ninguém se põe em outra empresa', () => como(bia, `insert into membros(empresa_id,usuario_id,nome,papel) values ($1,$2,'Bia','dono')`, [o1, bia.id]))
{ const fe = await pessoa('fe'), [c] = await como(ana, `insert into convites(empresa_id,papel,cargo,nome) values ($1,'dentista','Dono da oficina','Fê') returning token`, [o1]); passa('convite mostra o cargo digitado', (await como(null, 'select ver_convite($1) v', [c.token]))[0].v.cargo === 'Dono da oficina'); await como(fe, 'select aceitar_convite($1,$2)', [c.token, 'Fê Costa'])
  const [m] = await como(fe, 'select papel, cargo from membros where usuario_id=$1', [fe.id]); passa('cargo digitado vem do convite', m.cargo === 'Dono da oficina' && m.papel === 'dentista'); passa('cargo é só o nome, não dá acesso', (await como(fe, `update empresas set nome='Minha' where id=$1 returning id`, [o1])).length === 0)
  passa('ninguém troca o próprio cargo', (await como(fe, `update membros set cargo='Chefe' where usuario_id=$1 returning id`, [fe.id])).length === 0); passa('dono troca o cargo', (await como(ana, `update membros set cargo='Auxiliar' where usuario_id=$1 returning id`, [fe.id])).length === 1) }
await barra('empresa não fica sem dono', () => como(ana, `update membros set ativo=false where usuario_id=$1`, [ana.id]), 'pelo menos um dono')
await barra('dono não troca o produto', () => como(ana, `update empresas set produto='outro' where id=$1`, [o1]), 'permission denied')

console.log('Encaixe'); const e1 = await criar(ana, 'encaixe'); await convidar(ana, e1, 'recepcao', caio); await convidar(ana, e1, 'dentista', dani)
const memE = async u => (await db.query('select id from membros where usuario_id=$1 and empresa_id=$2', [u.id, e1])).rows[0].id
const [f1] = await como(ana, `insert into enc_profissionais(empresa_id,nome,membro_id) values ($1,'Marina Leal',$2) returning id`, [e1, await memE(dani)]), [f2] = await como(ana, `insert into enc_profissionais(empresa_id,nome) values ($1,'Fábio Couto') returning id`, [e1])
const [pc] = await como(ana, `insert into enc_procedimentos(empresa_id,nome,minutos,valor) values ($1,'Limpeza',60,180) returning id`, [e1]); const pac = []; for (const n of ['Lurdes', 'Caio B', 'Teresa']) pac.push((await como(caio, 'insert into enc_pacientes(empresa_id,nome) values ($1,$2) returning id', [e1, n]))[0].id)
const am = h => { const d = new Date(Date.now() + 864e5); d.setUTCHours(h, 0, 0, 0); return d.toISOString() }, marcar = (u, f, pa, a, b) => como(u, `insert into enc_consultas(empresa_id,profissional_id,paciente_id,procedimento_id,inicio,fim) values ($1,$2,$3,$4,$5,$6) returning *`, [e1, f, pa, pc.id, a, b])
const [c1] = await marcar(caio, f1.id, pac[0], am(12), am(13)); await barra('dois no mesmo horário', () => marcar(caio, f1.id, pac[1], am(12), am(13)), 'sem_conflito'); await marcar(caio, f2.id, pac[1], am(12), am(13))
passa('dentista vê só a própria agenda', (await como(dani, 'select id from enc_consultas')).length === 1); passa('dentista vê só paciente dele', (await como(dani, 'select id from enc_pacientes')).length === 1)
await barra('dentista não marca', () => marcar(dani, f1.id, pac[2], am(15), am(16)), 'row-level security'); await barra('dentista não remarca', () => como(dani, 'update enc_consultas set inicio=$2 where id=$1', [c1.id, am(11)]), 'recepção')
passa('dentista marca como chegou', (await como(dani, `update enc_consultas set situacao='chegou' where id=$1 returning id`, [c1.id])).length === 1); await como(dani, `update enc_consultas set situacao='marcada' where id=$1`, [c1.id])
await como(null, 'select responder_consulta($1,false)', [c1.token]); passa('paciente cancela pelo link', (await como(caio, 'select situacao from enc_consultas where id=$1', [c1.id]))[0].situacao === 'cancelada')
const of = []; for (const i of [1, 2]) { const [w] = await como(caio, 'insert into enc_espera(empresa_id,paciente_id,procedimento_id) values ($1,$2,$3) returning id', [e1, pac[i], pc.id]); of.push((await como(caio, 'insert into enc_ofertas(empresa_id,espera_id,profissional_id,inicio,fim) values ($1,$2,$3,$4,$5) returning token', [e1, w.id, f1.id, am(12), am(13)]))[0].token) }
const r = await Promise.all(of.map(t => como(null, 'select responder_oferta($1,true) v', [t]))); passa('dois aceitam a mesma vaga, só um leva', r.map(x => x[0].v.situacao).sort().join() === 'aceita,perdida')
passa('quem levou sai da espera', (await como(caio, 'select id from enc_espera where ativo')).length === 1); passa('consulta criada e confirmada', (await como(caio, `select id from enc_consultas where da_espera and situacao='confirmada'`)).length === 1)

passa('desativado perde o acesso na hora', (await como(ana, 'update membros set ativo=false where id=$1 returning id', [await memE(caio)])).length === 1 && (await como(caio, 'select id from enc_consultas')).length === 0)
passa('token inventado não abre nada', (await como(null, 'select ver_consulta($1) v', [uid()]))[0].v === null)
console.log(`\n${ok} passaram, ${mal} falharam`); process.exit(mal ? 1 : 0)
