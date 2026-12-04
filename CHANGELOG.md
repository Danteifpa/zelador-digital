# Histórico de versões

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). Datas no fuso de Brasília.

## [Não lançado]

### Adicionado
- Categorias "Queima de lixo / fumaça", "Foco de incêndio em vegetação" e "Terreno seco / risco de queimada", encaminhadas ao meio ambiente, com aviso para ligar 193 quando há fogo. Exige a migração `20261204220000_categorias_queimadas.sql` antes de publicar o app.
- Indicador de fumaça (PM2.5 acima de 25) e de calor seco (34 °C ou mais com umidade até 45%), com dados do Open-Meteo guardados no celular (IndexedDB) para uso sem internet.
- Selo "Alerta Queimada / El Niño" no Painel, com +2 na urgência e +1 na tendência da matriz GUT (teto 5) para as três categorias de queimada.
- Rua/passarela e bairro preenchidos pelo GPS no registro (Nominatim/OpenStreetMap), com edição manual; entram na descrição da ocorrência. Sem internet, o registro segue como antes.
- Selo "Risco Climático (Chuva Prevista)" para alagamento, esgoto, lixo e bueiro quando a chance de chuva nas próximas 24 horas passa de 60% (Open-Meteo), com +1 na urgência da matriz GUT (teto 5).
- Encaminhamento de chamados por órgão, com regra de acesso por órgão no banco.
- Prazo de atendimento por órgão, aviso de atraso e filtro "Atrasados" no Painel de Gestão.
- Ordem de serviço para a equipe de campo (A4 ou WhatsApp) e relatório mensal por órgão e bairro.
- Painel de Gestão em duas colunas no computador.
- Marca, cidade e categorias configuráveis por prefeitura (variáveis `VITE_MARCA_*` e `VITE_CATEGORIAS`).

### Alterado
- Novo nome: **Rua Viva** (antes Zelador Digital; "Bora Zelar" foi descartado por conflito com a marca ZELAR no INPI). O símbolo vira uma rua em curva com o pino (antes um Z), com ícones e imagem de compartilhamento novos; o protocolo segue no formato ZD-XXXXXX.
- Nova identidade visual "Rota": símbolo (Z feito de rua com o pino do problema), nome em dois pesos com a fonte Sora (embutida, funciona offline), ícones do app, favicon, imagem de compartilhamento e cartaz atualizados. Cor principal #1D4ED8 e detalhe #F59E0B.
- Código reorganizado: o App.jsx caiu de ~2.450 para ~1.240 linhas, com telas em `src/telas/`, modais em `src/components/` e funções auxiliares em `src/lib/` (sem mudança de comportamento).

### Alterado (licença)
- O projeto passa da licença MIT para a **GNU AGPL-3.0** a partir desta versão. Quem oferecer o app pela internet precisa publicar o código-fonte das mudanças. Versões anteriores continuam sob a MIT. A marca "Zelador Digital" não é licenciada.

### Adicionado
- Tutorial "Como usar o app" em 9 passos, com leitura em voz alta, botão de compartilhar e atalhos para cada ação. Acesso pela tela inicial, pela apresentação, pelo menu Sobre e por `?aba=ajuda`.
- Questionário de usabilidade (SUS) anônimo e opcional depois do registro, com resultado no Painel (média, avaliação, média por pergunta e sugestões).
- Limpeza automática, toda semana, das fotos que não pertencem a nenhum registro (mais de 7 dias).
- Backup semanal criptografado do banco no GitHub Actions (precisa de dois segredos; veja docs/BACKUP.md).
- CI com banco descartável: a cada PR um Supabase local aplica todas as migrações do zero, roda 20 testes das regras do banco e 4 testes de ponta a ponta (Playwright) com o app de verdade.
- Verificação em duas etapas para gestores (app autenticador). Depois de ativada, a senha sozinha não abre o Painel.
- Proteção de privacidade na foto: rostos são borrados automaticamente no próprio celular antes do envio, e o botão "Borrar área" permite esconder placas, números de casa ou qualquer outra parte da foto.
- Bairro automático: cada registro recebe o bairro pelo GPS (limites do OpenStreetMap).
- Página pública "Transparência por bairro": em aberto, resolvidos, tempo médio de resolução e problemas esperando há mais de 30 dias.
- Dados abertos: download em planilha (CSV) e mapa (GeoJSON), sem fotos nem descrições e com localização arredondada.
- Registro de erros do app, sem dados pessoais, visível no Painel (aba Relatórios).
- Quatro tipos de problema novos: Alagamento, Árvore / Galho, Calçada Quebrada e Sinalização, com ícones e cores próprias no mapa.
- Botão "Denunciar foto ou registro" no detalhe da ocorrência. Com 3 denúncias a foto fica oculta até a gestão revisar.
- Filtro "Denunciados" no Painel, com os motivos e as ações "Manter foto" e "Remover foto".
- Aviso no passo da foto: "Fotografe o problema, não pessoas nem placas de carro".
- Limite de registros por conexão (8 por hora, 20 por dia) para evitar abusos; gestores não têm limite.

### Alterado
- Cartaz A4 novo ("Quem vai consertar a sua rua?") e QR Code com a identidade do app, na janela de divulgação e na impressão.

### Corrigido
- O cartaz A4 agora sai com o QR Code na impressão, pelos dois botões (tela inicial e janela do QR Code), e sempre aponta para o endereço oficial.

### Alterado
- Painel de Gestão reorganizado: abas Chamados, Mapa e Relatórios; lista logo abaixo dos números (que filtram ao tocar); um chamado por linha, que abre os detalhes; status atual sem botão e próximos passos claros; "Excluir chamado" separado, com confirmação que mostra o protocolo ([#32](https://github.com/Danteifpa/zelador-digital/pull/32)).
- Tela inicial: o convite "Instalar aplicativo" saiu do topo e virou uma linha discreta depois das ações principais.
- Modo Fácil mais forte: texto 25% maior (inclusive os textos pequenos), mais contraste e barra de navegação mais alta, com ícones e nomes maiores.

### Corrigido
- O mapa e o botão de localização não ficam mais por cima do cabeçalho e da barra de navegação.
- O detalhe do chamado mostra o protocolo `ZD-…` e o ícone da categoria.
- Os "Avisos & Comunicados" de exemplo foram trocados por "Novidades do app" reais.
- Textos mais simples e no padrão do Brasil: "Buraco na Rua", "Todos os tipos", "Registrado / Em análise / Resolvido", "Ver no Google Maps", "E-mail" e distâncias como "3,7 km".
- Filtros sem barra de rolagem cinza no computador.

## [1.1.0] — 2026-11-11

Vizinhos confirmam problemas, registros offline chegam sozinhos e o código passa a ser testado automaticamente.

### Adicionado
- "Também vi este problema": vizinhos confirmam um chamado já aberto em vez de registrar outro igual. Aparece no aviso de chamado semelhante, no detalhe e na lista; no Painel, chamados com 3 ou mais confirmações sobem na prioridade GUT ([#23](https://github.com/Danteifpa/zelador-digital/pull/23)).
- Envio em segundo plano: no Android, registros feitos sem internet são enviados sozinhos quando a rede volta, mesmo com o app fechado, com o aviso "Registro enviado" ([#26](https://github.com/Danteifpa/zelador-digital/pull/26)).
- Testes automáticos com Vitest (47 testes) rodando no CI: estados, protocolo, prioridade GUT, "Também vi", fila offline, envio em segundo plano e ErrorBoundary ([#27](https://github.com/Danteifpa/zelador-digital/pull/27)).

### Alterado
- O CI bloqueia PRs com testes falhando ou avisos do verificador de código ([#27](https://github.com/Danteifpa/zelador-digital/pull/27), [#28](https://github.com/Danteifpa/zelador-digital/pull/28)).
- README convertido para UTF-8 ([#27](https://github.com/Danteifpa/zelador-digital/pull/27)).

### Corrigido
- Zerados os 13 problemas do verificador de código (ESLint) ([#28](https://github.com/Danteifpa/zelador-digital/pull/28)).
- Aviso de erro de seção com grafia do Brasil ("seção") ([#27](https://github.com/Danteifpa/zelador-digital/pull/27)).

### Segurança
- A função antiga `incrementar_apoio` (que deixava qualquer pessoa somar apoios sem limite) foi trocada por `apoiar_ocorrencia`: 1 apoio por aparelho e limite por hora por origem ([#23](https://github.com/Danteifpa/zelador-digital/pull/23)).
- Novo par de chaves dos avisos push; a chave privada fica só nos segredos do Supabase ([#24](https://github.com/Danteifpa/zelador-digital/pull/24), [#25](https://github.com/Danteifpa/zelador-digital/pull/25)).

## [1.0.0] — 2026-11-10

Primeira versão organizada do Zelador Digital, publicada em [zeladordigital.vercel.app](https://zeladordigital.vercel.app).

### Adicionado
- Assistente de registro em 4 passos com câmera, GPS e protocolo gerado no celular ([#2](https://github.com/Danteifpa/zelador-digital/pull/2)).
- Login dos gestores com Supabase Auth e regras de acesso (RLS) no banco ([#4](https://github.com/Danteifpa/zelador-digital/pull/4)).
- Modo offline completo: fila em IndexedDB, lista e mapa sem internet, aviso de versão nova, ícone próprio e atalhos do ícone ([#7](https://github.com/Danteifpa/zelador-digital/pull/7)).
- Avisos push ao morador quando o status do protocolo muda ([#11](https://github.com/Danteifpa/zelador-digital/pull/11)).
- Domínio oficial `zeladordigital.vercel.app` ([#5](https://github.com/Danteifpa/zelador-digital/pull/5)).

### Alterado
- Interface em português do Brasil ([#9](https://github.com/Danteifpa/zelador-digital/pull/9)).
- App mais leve em celulares simples: −30% no carregamento, foto comprimida uma só vez, zoom permitido ([#6](https://github.com/Danteifpa/zelador-digital/pull/6)).
- Estados unificados: Pendente → Em análise → Resolvido, com restrição no banco ([#8](https://github.com/Danteifpa/zelador-digital/pull/8)).
- Código reorganizado: tela inicial e Painel de Gestão divididos em componentes ([#1](https://github.com/Danteifpa/zelador-digital/pull/1), [#10](https://github.com/Danteifpa/zelador-digital/pull/10)).

### Corrigido
- Telas brancas em caso de erro (Error Boundaries) e perdas de fotos/registros na fila offline ([#3](https://github.com/Danteifpa/zelador-digital/pull/3)).

### Segurança
- Fechada a falha que permitia a qualquer pessoa alterar ou excluir ocorrências sem login; PIN fixo removido do código ([#4](https://github.com/Danteifpa/zelador-digital/pull/4)).

[Não lançado]: https://github.com/Danteifpa/zelador-digital/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/Danteifpa/zelador-digital/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/Danteifpa/zelador-digital/releases/tag/v1.0.0
