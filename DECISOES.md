# Decisões

Perguntas feitas antes de construir, com a resposta escolhida. Mudou de ideia em alguma? O lugar de mexer está entre parênteses.

## Produto

**Cancelou, e agora?** O buraco aparece na agenda e no sino. Clicou, a lista de espera se ordena por quem cabe naquele tempo, turno e profissional.

**Chama um ou vários?** Vários. O primeiro que aceitar fica; pros outros o link avisa que a vaga já foi.

**Dois encaixes no mesmo horário?** O banco não deixa, mesmo com duas pessoas clicando juntas.

**O que o link do paciente mostra?** Dia, hora e profissional. O procedimento não, porque outra pessoa pode ver o celular.

**O dentista vê tudo?** Só a própria agenda.

## Conta e equipe

**Quem é a conta: a pessoa ou a empresa?** A empresa. Os dados são dela. Cada pessoa tem o próprio login e pode participar de mais de uma (`0001_base.sql`).

**Como o funcionário entra?** O dono cria um convite com nome e cargo e manda o link no WhatsApp. O link vale 7 dias e serve uma vez. Ninguém divide senha.

**E se o cargo tiver outro nome na empresa?** O dono digita o nome ("Projetista", "Auxiliar") e escolhe qual acesso ele tem. O nome aparece na tela; quem manda na permissão é o acesso (`0005_cargo.sql`).

**E quando alguém sai?** O dono desativa. A pessoa perde o acesso na hora e o histórico dela fica.

**O dono pode se trancar pra fora?** Não. O banco recusa tirar o último dono.

**O cliente final cria conta?** Não. Ele recebe um link com código impossível de adivinhar. Menos passo, mais resposta. Quem tem o link vê aquela proposta, consulta ou conserto, e nada além.

**Onde mora a permissão?** No banco. A tela só esconde o botão; quem barra é a regra no Postgres.

**WhatsApp automático?** Ainda não. O app escreve a mensagem e abre o WhatsApp; a pessoa aperta enviar. A API oficial cobra por mensagem e pede conta aprovada, então fica pra quando houver cliente.
