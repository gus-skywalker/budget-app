# Implementação de fluidez, aquisição e medição

19/12/2026 · CoBudget · versão local preparada para revisão/publicação.

> Atualização de 20/12/2026: publicação concluída. Veja [publicacao-monitoramento-2026-12-20.md](publicacao-monitoramento-2026-12-20.md). O texto abaixo registra a preparação anterior à publicação.

## Resultado e limite

Implementação nos repositórios `budget-app`, `budget-api`, `auth` e `cobudget-admin`.
A versão da Oracle foi apenas consultada. Não houve publicação, mudança de orçamento,
reativação de anúncios, criação de conta real ou cobrança de teste.

A página não deve depender de consentimento publicitário para funcionar nem para
fornecer sinais operacionais agregados. O envio de dados à Meta continua dependendo
expressamente da finalidade 5. A preferência de medição (4) não autoriza publicidade.
Isso separa ausência de rastreamento de possível abandono e evita falsificar conversões.

## Mudanças

| Frente | Implementação |
|---|---|
| Primeira renderização | Estado local restaurado sem bloquear a landing; bootstrap de rede único, aguardado nos destinos que dependem de sessão. Auth bootstrap 8 s; userinfo e lista de workspaces 10 s. |
| Pacote inicial | Rotas e componentes privados sob demanda; registro do Vuetify por auto-import do plugin existente. |
| Imagens e vídeos | Quatro fotos e três posters em WebP; imagem principal prioritária, imagens inferiores lazy; previews de vídeo só recebem `src` e reproduzem quando entram na área visível. Economia de dados/movimento reduzido preservam poster e expansão manual. |
| Servidor estático | Compressão gzip; assets com hash e cache imutável; HTML com revalidação; fallback SPA preservado. |
| Chegada HTTP | Logs JSON somente para quatro rotas públicas, preservando a rota original após fallback SPA. Sem IP, query, UA, cookies ou referrer. API operacional retorna contagens agregadas de uma amostra limitada dos logs retidos. |
| Página visível | Sinais próprios de frame após montagem; FCP e LCP nativos do navegador, em faixas de duração. Sem cookie ou ID persistente de visitante. |
| Saúde da medição | Contadores agregados de publicidade aceita/recusada/desconhecida, medição aceita, SDK carregado/falho e PageView emitido. Não equivale a pessoas únicas ou recebimento pela Meta. |
| Continuidade da atribuição | `fbclid` real formatado como `fbc` somente após consentimento e em rota pública; códigos UTM limitados; retenção máxima de 90 dias e limpeza na revogação. Nenhum identificador inventado para tráfego orgânico. |
| Cadastro Google | Recibo opaco criado pelo auth somente após persistir conta OAuth nova. Consumo autenticado e atômico, validade lógica de 10 min, índice TTL e limpeza periódica. Login existente/reativação não geram cadastro novo. |
| Entrega de conversão | Outbox registra entrega efetiva, última tentativa e categoria/HTTP/código/subcódigo sanitizados. Nunca tokens, corpos HTTP ou dados pessoais no diagnóstico. |
| Administração | Nova página `/marketing`: amostra de HTTP, saúde/renderização/FCP/LCP, fatos reais de trial/primeiro pagamento, cobertura e entrega. Funil de cadastros existente continua disponível. |

A migração **V43** é aditiva: cria `landing_signal_hourly`, acrescenta diagnóstico à
outbox e códigos de campanha ao consentimento. V42 permanece inalterada.

O endpoint público `POST /marketing/landing-signal` aceita apenas rota/evento/duração
em listas fechadas, exige origem pública permitida e limita gravações a 600/minuto
por processo. É uma contagem operacional aproximada, não prova de pessoa ou sessão.
Armazena agregados por hora, por até 30 dias, e não retorna dados públicos.

A consulta administrativa é `GET /observability/marketing/summary`, protegida por
`AdminOnly`, limitada a 30 dias. Credenciais são representadas apenas por presença.
Amostras HTTP usam `POST /v1/landing/traffic` na API operacional existente, com a mesma
verificação de ADMIN global/operador. Somente o container frontend permitido é lido.

FCP/LCP são da navegação inicial. LCP é encerrado na primeira interação, saída,
ocultação ou troca de rota; navegadores sem suporte podem não fornecer dados.
A tela mostra média e faixa aproximada de p75, nunca um percentil exato inferido
sem amostras. Agregados de landing têm resolução horária. HTTP é melhor esforço
sobre até 2.000 linhas; truncamento e retenção são explicitados.

A integração não acompanha uma pessoa entre dispositivos ou outro navegador aberto
pelo email. Não há identificação probabilística nem envio de dados bancários.

## Resultado dos checks

- Frontend: 72 testes relevantes de serviços, rotas, consentimento, atributos,
  paint metrics, vídeos, userStore, onboarding, oferta e checkout.
- Budget API: 12 testes de marketing/monitoramento; compilação e pacote Quarkus.
- Auth: 13 testes de recibos/OAuth, email e cookies; compilação e bootJar. Testes
  usam mock maker sem instrumentação dinâmica para execução em ambiente restrito.
- Admin: 10 testes de contratos/sessão, 32 testes operacionais e build TypeScript/Vite.
- PostgreSQL 16 descartável, rede desabilitada: V42+V43, aquisição, fatura zero,
  renovações, consentimento ausente/tardio/revogado, replay, corrida de revogação,
  locks, upsert de contadores e quatro consultas reais do resumo administrativo.
- Nginx descartável, rede desabilitada: sintaxe, fallback SPA, contagem de raiz e
  rota com parâmetros sem vazamento, exclusão de rota privada, gzip com cabeçalho Via de proxy e cache imutável.
- Navegador na versão compilada: landing, recusa de publicidade, Casa e login;
  largura móvel de 390 px sem overflow horizontal, imagens otimizadas e sem erro de
  console capturado. Pixel fica desabilitado em localhost por projeto.

Os resultados quantitativos do build e os hashes estão em
`validacao-implementacao-2026-12-19.json` nesta pasta.
O script `budget-api/tools/verify_meta_marketing_sql.py` foi atualizado para repetir
as verificações SQL somente contra um container descartável com prefixo obrigatório.

## Publicação controlada

1. Revisar o diff destes quatro repositórios. Preservar os arquivos preexistentes
   modificados de infraestrutura/auth; não publicar árvores inteiras inadvertidamente.
2. Conferir imagens contra a baseline no JSON de validação e obter backup verificado.
3. Publicar budget-api com V43 e verificar readiness + proteção do resumo administrativo.
   Se a migração automática estiver desabilitada, aplicá-la explicitamente antes de
   executar o dispatcher novo. Não alterar V42 nem executar fixtures contra produção.
4. Publicar auth com recibo OAuth; preservar issuer, chaves, cookies e configuração
   de sessões atuais. Não mudar scopes ou permissões OAuth.
5. Publicar frontend incluindo WebP, chunks e Nginx; verificar HTML revalidado, gzip,
   JS/rotas sem 404 e logs `landing_http` sanitizados. O bundle antigo não é a nova versão.
6. Atualizar apenas código da API operacional, mantendo operador/credenciais existentes,
   e publicar/atualizar o admin. Não ampliar acessos nem interromper serviços de negócio
   para instalar o painel. Verificar `/marketing` autenticado e os dois endpoints sem token.
7. Comparar renderizações, FCP/LCP e entrega por período/fuso iguais. Confirmar que o
   painel não apresenta token e que falha na medição não interfere em signup/checkout.

Flags: `VITE_META_TRACKING_ENABLED` e `VITE_LANDING_METRICS_ENABLED` são de build e
controlam canais independentes. `marketing.monitoring.enabled` controla ingestão
operacional no backend. `META_CONVERSIONS_ENABLED` continua independente do Pixel.

Reversão de aplicação preserva V43 e dados; não apagar tabela/colunas para reverter
imagens. Não reativar anúncios automaticamente como parte da publicação.

## Validação externa obrigatória após publicação

- Confirmar `PageView` real no dataset **2021779511930150**, abrindo a prévia no
  navegador interno do Instagram/Facebook e em dados móveis, com e sem publicidade.
- Testar novo cadastro com senha e novo cadastro Google; login Google recorrente
  não deve gerar `CompleteRegistration`.
- Confirmar um trial controlado no histórico interno, outbox e Eventos de Teste da Meta.
  Não simular venda real e não disparar Purchase para fatura de R$ 0.
- No Crush/Meta, conferir dataset e objetivo. A campanha fornecida estava otimizada
  para **Purchase**, mas a oferta de entrada tem **30 dias grátis**. Usar **StartTrial**
  como candidato ao teste de aquisição após confirmar recebimento; Purchase continua
  reservado ao primeiro pagamento positivo. Não alterar orçamento/religar sem revisão.
- `SENT` é aceitação da API, não atribuição. Conferir atribuição no Ads Manager/Crush.
- Consentimento pode reduzir a cobertura publicitária; o limiar de 70% do Crush
  não é prova de falha de site. Avaliar critérios de pausa com essa diferença em mente.
- Conferir que `test_event_code` foi retirado e que a validação não contaminou métricas.

## Bloqueios restantes

A publicação ainda precisa ser realizada e a configuração efetiva do conjunto de
anúncios continua dependendo da sessão administrativa da Meta/Crush. Os testes de
código, SQL e navegador local não substituem recebimento real nem medição em 4G.
