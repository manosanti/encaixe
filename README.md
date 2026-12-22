# Encaixe

Agenda pra clínica que preenche horário cancelado. Quando alguém desmarca, o sistema mostra quem da lista de espera cabe naquela vaga, e o primeiro que aceitar pelo link fica com ela.

![Agenda do dia com um horário cancelado e, ao lado, a lista de quem cabe nele](docs/vaga.webp)

Projeto próprio, sem cliente por trás. A empresa, as pessoas e os valores da demonstração são inventados.

## O que faz

- **Vaga preenchida pela espera:** a lista se ordena por quem cabe no tempo, no turno e no profissional.
- **Vários chamados, um horário:** dá pra chamar mais de uma pessoa. O banco garante que só uma leva, mesmo com duas aceitando juntas.
- **Agenda por profissional ou semana:** arrastar remarca, e o conflito de horário é barrado no banco.
- **Confirmação por link:** o paciente confirma ou desmarca sem criar conta. O procedimento não aparece no link.

![Página que o paciente recebe, com o horário e os botões de aceitar ou recusar](docs/paciente.webp)

![Agenda da semana no tema escuro](docs/semana.webp)

## Quem vê o quê

| Cargo | Acesso | Conta de demonstração |
|---|---|---|
| Dono | tudo, inclusive relatório, ajustes e equipe | `dona@demo.com` |
| Recepção | agenda de todos, pacientes e lista de espera | `recepcao@demo.com` |
| Dentista | só a própria agenda e os próprios pacientes | `dentista@demo.com` |

## Tecnologia

React 18, TypeScript, Vite, Supabase (PostgreSQL, Row Level Security, Realtime e Auth), CSS puro.

- **Conflito de horário resolvido no banco:** uma restrição de exclusão do Postgres (`btree_gist`) impede duas consultas no mesmo horário, mesmo com dois cliques ao mesmo tempo.
- **Permissão no banco:** a tela só esconde o botão. Quem barra é a regra no Postgres.
- **Sem biblioteca de calendário:** a grade, o arrastar e o cálculo de buracos são código próprio.

## Rodar

```
npm install
npm run dev
```

Sem configurar nada, abre em **demonstração**: os dados ficam no navegador e voltam ao exemplo a cada dia. Dá pra entrar com um clique no cargo ou com as contas acima, senha `demo1234`.

## Ligar no Supabase

1. Crie um projeto no [Supabase](https://supabase.com).
2. No SQL Editor, rode os arquivos de `supabase/migrations` em ordem, do `0001` ao `0005`.
3. Copie `.env.example` pra `.env` e preencha com a URL e a chave `anon`. Nunca use a `service_role` aqui.
4. Em Authentication, URL Configuration, ponha o endereço do site. É pra lá que volta o link de "esqueci a senha".
5. `npm run build` gera a pasta `dist`, que é um site estático.
6. Abra o site, crie sua conta e a empresa. Você vira o dono e convida a equipe por link.

Login com Google é opcional: ligue o provedor no Supabase e ponha `VITE_LOGIN_GOOGLE=1` no `.env`.

## Testes

```
npm run tipos
npm run teste
```

Os testes rodam as migrações num Postgres embutido ([PGlite](https://pglite.dev)) e tentam furar as permissões. Conferem, por exemplo, que uma clínica não lê a outra, que o dentista só vê a própria agenda, que dois pacientes não ficam no mesmo horário e que só um leva a vaga.

## Onde fica cada coisa

| Pasta | O que tem |
|---|---|
| `supabase/migrations` | tabelas, regras e permissões |
| `src/Agenda.tsx` | grade do dia e da semana, arrastar e lista de espera |
| `src/Paciente.tsx` | páginas que o paciente abre pelo link |
| `src/Telas.tsx` | confirmações, pacientes, relatório e ajustes |
| `src/base/` | login, convite, equipe, tema, conexão com o banco e modo demonstração |
| `testes` | testes do banco |

O porquê de cada escolha está em [DECISOES.md](DECISOES.md).

## O que falta

- Testar login, tempo real e envio de e-mail num projeto Supabase de verdade. Nos testes, a autenticação é imitada.
- Cobrança: não há assinatura nem limite por plano.
- O WhatsApp abre com a mensagem pronta, e a pessoa aperta enviar. Não há envio automático.
- Dado de paciente é dado sensível na LGPD. Precisa de termo, política de privacidade e contrato com a clínica. O Encaixe não é prontuário: não registre diagnóstico nas observações.
