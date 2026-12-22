-- Encaixe
create table enc_profissionais (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references empresas on delete cascade,
  membro_id uuid references membros on delete set null, -- liga o dentista ao login dele
  nome text not null check (length(trim(nome)) between 2 and 80),
  especialidade text not null default '',
  cor int not null default 0,
  horarios jsonb not null default '{"1":[["08:00","12:00"],["13:00","18:00"]],"2":[["08:00","12:00"],["13:00","18:00"]],"3":[["08:00","12:00"],["13:00","18:00"]],"4":[["08:00","12:00"],["13:00","18:00"]],"5":[["08:00","12:00"],["13:00","18:00"]]}',
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
create table enc_procedimentos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references empresas on delete cascade,
  nome text not null check (length(trim(nome)) > 0),
  minutos int not null check (minutos between 10 and 480),
  valor numeric not null default 0 check (valor >= 0),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
-- De propósito: nada de prontuário, diagnóstico ou remédio aqui. "obs" é recado de recepção.
create table enc_pacientes (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references empresas on delete cascade,
  nome text not null check (length(trim(nome)) between 2 and 80),
  telefone text not null default '',
  obs text not null default '' check (length(obs) <= 300),
  criado_em timestamptz not null default now()
);
create table enc_consultas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references empresas on delete cascade,
  profissional_id uuid not null references enc_profissionais on delete cascade,
  paciente_id uuid not null references enc_pacientes on delete cascade,
  procedimento_id uuid not null references enc_procedimentos,
  inicio timestamptz not null, fim timestamptz not null,
  situacao text not null default 'marcada' check (situacao in ('marcada','confirmada','chegou','atendendo','concluida','faltou','cancelada')),
  da_espera boolean not null default false,
  avisada_em timestamptz,
  token uuid not null unique default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  check (fim > inicio),
  -- dois pacientes nunca ocupam o mesmo horário do mesmo profissional, nem se duas pessoas marcarem juntas
  constraint sem_conflito exclude using gist (profissional_id with =, tstzrange(inicio, fim) with &&) where (situacao not in ('cancelada','faltou'))
);
create table enc_bloqueios (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references empresas on delete cascade,
  profissional_id uuid not null references enc_profissionais on delete cascade,
  inicio timestamptz not null, fim timestamptz not null,
  motivo text not null default 'Bloqueado',
  criado_em timestamptz not null default now(), check (fim > inicio)
);
create table enc_espera (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references empresas on delete cascade,
  paciente_id uuid not null references enc_pacientes on delete cascade,
  procedimento_id uuid not null references enc_procedimentos,
  periodo text not null default 'q' check (periodo in ('q','m','t')),
  profissional_id uuid references enc_profissionais on delete set null,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);
create table enc_ofertas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references empresas on delete cascade,
  espera_id uuid not null references enc_espera on delete cascade,
  profissional_id uuid not null references enc_profissionais on delete cascade,
  inicio timestamptz not null, fim timestamptz not null,
  situacao text not null default 'enviada' check (situacao in ('enviada','aceita','recusada','perdida')),
  token uuid not null unique default gen_random_uuid(),
  criado_em timestamptz not null default now()
);
create index on enc_consultas (empresa_id, inicio); create index on enc_ofertas (empresa_id, inicio); create index on enc_pacientes (empresa_id, nome); create index on enc_espera (empresa_id);

create function enc_meu(p uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from enc_profissionais x join membros m on m.id = x.membro_id where x.id = p and m.usuario_id = auth.uid() and m.ativo) $$;
create function enc_atendo(pac uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from enc_consultas c where c.paciente_id = pac and enc_meu(c.profissional_id)) $$;

do $$ declare t text; begin
  foreach t in array array['enc_profissionais','enc_procedimentos','enc_pacientes','enc_consultas','enc_bloqueios','enc_espera','enc_ofertas'] loop
    execute format('alter table %I enable row level security', t); end loop;
  foreach t in array array['enc_profissionais','enc_procedimentos'] loop
    execute format('create policy ler on %I for select to authenticated using (papel_em(empresa_id) is not null)', t);
    execute format('create policy dono on %I for all to authenticated using (papel_em(empresa_id) = ''dono'') with check (papel_em(empresa_id) = ''dono'')', t); end loop;
  foreach t in array array['enc_pacientes','enc_consultas','enc_bloqueios','enc_espera','enc_ofertas'] loop
    execute format('create policy recepcao on %I for all to authenticated using (papel_em(empresa_id) in (''dono'',''recepcao'')) with check (papel_em(empresa_id) in (''dono'',''recepcao''))', t); end loop;
end $$;
create policy dentista_ve on enc_consultas for select to authenticated using (papel_em(empresa_id) = 'dentista' and enc_meu(profissional_id));
create policy dentista_anda on enc_consultas for update to authenticated using (papel_em(empresa_id) = 'dentista' and enc_meu(profissional_id)) with check (papel_em(empresa_id) = 'dentista' and enc_meu(profissional_id));
create policy dentista_ve on enc_pacientes for select to authenticated using (papel_em(empresa_id) = 'dentista' and enc_atendo(id));
create policy dentista_bloqueia on enc_bloqueios for all to authenticated using (papel_em(empresa_id) = 'dentista' and enc_meu(profissional_id)) with check (papel_em(empresa_id) = 'dentista' and enc_meu(profissional_id));

create function enc_so_situacao() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if papel_em(new.empresa_id) = 'dentista' and (new.inicio,new.fim,new.paciente_id,new.profissional_id,new.procedimento_id) is distinct from (old.inicio,old.fim,old.paciente_id,old.profissional_id,old.procedimento_id) then
    raise exception 'Quem remarca é a recepção'; end if;
  return new;
end $$;
create trigger so_situacao before update on enc_consultas for each row execute function enc_so_situacao();

-- Lado do paciente
create function ver_consulta(t uuid) returns jsonb language sql stable security definer set search_path = public as
$$ select jsonb_build_object('nome',split_part(p.nome,' ',1),'inicio',c.inicio,'fim',c.fim,'situacao',c.situacao,'profissional',f.nome,'clinica',e.nome,'telefone',e.telefone,'endereco',coalesce(e.config->>'endereco',''),'passou',c.inicio < now())
   from enc_consultas c join enc_pacientes p on p.id=c.paciente_id join enc_profissionais f on f.id=c.profissional_id join empresas e on e.id=c.empresa_id where c.token = t $$;
create function responder_consulta(t uuid, vai boolean) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  update enc_consultas set situacao = case when vai then 'confirmada' else 'cancelada' end where token = t and situacao in ('marcada','confirmada') and inicio > now();
  if not found then raise exception 'Esta consulta não pode mais ser alterada por aqui. Ligue pra clínica.'; end if;
  return ver_consulta(t);
end $$;
create function ver_oferta(t uuid) returns jsonb language sql stable security definer set search_path = public as
$$ select jsonb_build_object('nome',split_part(p.nome,' ',1),'inicio',o.inicio,'fim',o.fim,'situacao',case when o.situacao='enviada' and o.inicio < now() then 'perdida' else o.situacao end,'profissional',f.nome,'clinica',e.nome,'telefone',e.telefone,'endereco',coalesce(e.config->>'endereco',''))
   from enc_ofertas o join enc_espera w on w.id=o.espera_id join enc_pacientes p on p.id=w.paciente_id join enc_profissionais f on f.id=o.profissional_id join empresas e on e.id=o.empresa_id where o.token = t $$;
-- Corrida: vários pacientes com a mesma vaga. A trava no profissional + a constraint sem_conflito garantem um só.
create function responder_oferta(t uuid, quero boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare o enc_ofertas; w enc_espera;
begin
  select * into o from enc_ofertas where token = t;
  if o.id is null then raise exception 'Oferta não encontrada'; end if;
  perform 1 from enc_profissionais where id = o.profissional_id for update;
  select * into o from enc_ofertas where token = t;
  if o.situacao <> 'enviada' then return ver_oferta(t); end if;
  if not quero then update enc_ofertas set situacao = 'recusada' where id = o.id; return ver_oferta(t); end if;
  select * into w from enc_espera where id = o.espera_id;
  begin
    if o.inicio < now() then raise exclusion_violation; end if;
    insert into enc_consultas (empresa_id, profissional_id, paciente_id, procedimento_id, inicio, fim, situacao, da_espera)
      values (o.empresa_id, o.profissional_id, w.paciente_id, w.procedimento_id, o.inicio, o.fim, 'confirmada', true);
  exception when exclusion_violation then
    update enc_ofertas set situacao = 'perdida' where id = o.id; return ver_oferta(t);
  end;
  update enc_ofertas set situacao = 'aceita' where id = o.id;
  update enc_ofertas set situacao = 'perdida' where profissional_id = o.profissional_id and situacao = 'enviada' and tstzrange(inicio,fim) && tstzrange(o.inicio,o.fim);
  update enc_espera set ativo = false where id = w.id;
  return ver_oferta(t);
end $$;

