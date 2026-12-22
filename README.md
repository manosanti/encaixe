<a href="https://manosanti.github.io/encaixe/"><img src="docs/capa.webp" width="100%" alt="Encaixe"></a>

<h1 align="center">Encaixe</h1>

<p align="center">Agenda pra clínica que preenche horário cancelado. Quando alguém desmarca, o sistema mostra quem da lista de espera cabe naquela vaga, e o primeiro que aceitar pelo link fica com ela.</p>

<p align="center">
  <a href="https://manosanti.github.io/encaixe/"><img src="https://img.shields.io/badge/Abrir%20demonstra%C3%A7%C3%A3o-0e7a43?style=for-the-badge" alt="Abrir demonstração"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-20232a?style=flat-square&logo=react&logoColor=white" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Supabase-171717?style=flat-square&logo=supabase&logoColor=white" alt="Supabase">
  <img src="https://img.shields.io/badge/PostgreSQL-4169e1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/Vite-646cff?style=flat-square&logo=vite&logoColor=white" alt="Vite">
</p>

## Veja funcionando

Marcos cancelou. A recepção chama a Lurdes, ela aceita pelo celular, e a agenda se preenche sozinha.

<img src="docs/demo.webp" width="100%" alt="Marcos cancelou. A recepção chama a Lurdes, ela aceita pelo celular, e a agenda se preenche sozinha.">

Quer testar? A demonstração abre sem cadastro:

1. Entre como **Recepção**, toque no sino e escolha **Vaga aberta**.
2. Toque em **Chamar** e depois em **Ver o que o paciente recebe**.
3. Aceite como paciente e volte: o horário já está preenchido.

## O que faz

- **Vaga preenchida pela espera:** a lista se ordena por quem cabe no tempo, no turno e no profissional.
- **Vários chamados, um horário:** dá pra chamar mais de uma pessoa. O banco garante que só uma leva, mesmo com duas aceitando juntas.
- **Agenda por profissional ou semana:** arrastar remarca, e o conflito de horário é barrado no banco.
- **Confirmação por link:** o paciente confirma ou desmarca sem criar conta. O procedimento não aparece no link.

<table>
  <tr>
    <td width="50%"><img src="docs/vaga.webp" alt="Quem cabe na vaga"><br><sub>Quem cabe na vaga</sub></td>
    <td width="50%"><img src="docs/semana.webp" alt="Semana de um profissional"><br><sub>Semana de um profissional</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/relatorio.webp" alt="Relatório do dono"><br><sub>Relatório do dono</sub></td>
    <td width="50%"><img src="docs/escuro.webp" alt="Tema escuro"><br><sub>Tema escuro</sub></td>
  </tr>
</table>

## Quem vê o quê

| Cargo | Acesso |
|---|---|
| Dono | tudo, inclusive relatório, ajustes e equipe |
| Recepção | agenda de todos, pacientes e lista de espera |
| Dentista | só a própria agenda e os próprios pacientes |

A permissão fica no banco, não só na tela.

## Por dentro

- **Conflito de horário resolvido no banco:** uma restrição de exclusão do Postgres (`btree_gist`) impede duas consultas no mesmo horário, mesmo com dois cliques ao mesmo tempo.
- **Sem biblioteca de calendário:** a grade, o arrastar e o cálculo de buracos são código próprio.
- **Testes que tentam furar as regras:** rodam as migrações num Postgres embutido ([PGlite](https://pglite.dev)) e conferem que uma clínica não lê a outra, que o dentista só vê a própria agenda, que dois pacientes não ficam no mesmo horário e que só um leva a vaga.
- **No ar a cada envio:** o GitHub Actions testa, monta e atualiza o site.

| Pasta | O que tem |
|---|---|
| `supabase/migrations` | tabelas, regras e permissões |
| `src/Agenda.tsx` | grade do dia e da semana, arrastar e lista de espera |
| `src/Paciente.tsx` | páginas que o paciente abre pelo link |
| `src/Telas.tsx` | confirmações, pacientes, relatório e ajustes |
| `src/base/` | login, convite, equipe, tema, conexão com o banco e modo demonstração |

O porquê de cada escolha está em [DECISOES.md](DECISOES.md).

## Rodar no seu computador

```bash
npm install
npm run dev
```

Sem configurar nada, abre em demonstração: os dados ficam no navegador e voltam ao exemplo a cada dia.

<details>
<summary><b>Ligar num banco de verdade (Supabase)</b></summary>

1. Crie um projeto no [Supabase](https://supabase.com).
2. No SQL Editor, rode os arquivos de `supabase/migrations` em ordem, do `0001` ao `0005`.
3. Copie `.env.example` pra `.env` e preencha com a URL e a chave `anon`. Nunca use a `service_role` aqui.
4. Em Authentication, URL Configuration, ponha o endereço do site.
5. Abra o site, crie sua conta e a empresa. Você vira o dono e convida a equipe por link.

Login com Google é opcional: ligue o provedor no Supabase e ponha `VITE_LOGIN_GOOGLE=1` no `.env`.

</details>

## Próximos passos

- Testar login, tempo real e envio de e-mail num projeto Supabase de verdade. Nos testes, a autenticação é imitada.
- Cobrança por assinatura.
- Envio automático pelo WhatsApp. Hoje ele abre com a mensagem pronta, e a pessoa aperta enviar.
- Dado de paciente é dado sensível na LGPD. Precisa de termo, política de privacidade e contrato com a clínica. O Encaixe não é prontuário: não registre diagnóstico nas observações.

---

Feito por [Lucas Santiago](https://github.com/manosanti). Projeto próprio: a empresa, as pessoas e os valores da demonstração são inventados.
