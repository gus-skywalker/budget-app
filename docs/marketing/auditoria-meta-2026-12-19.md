# Auditoria de chegada, medição e conversão — CoBudget

Data: 19/12/2026 (America/Sao_Paulo).
Escopo: leitura do código e dos recibos locais de publicação, testes locais do frontend,
consulta HTTP pública e inspeção do site no navegador. Nenhuma alteração no código da
aplicação, publicação, mudança de consentimento ou reativação de anúncios.

## Conclusão

Não há evidência suficiente para concluir que 29 dos 34 cliques falharam ao carregar
o site. O número de cinco visitas vem de uma medição publicitária que não equivale
ao total independente de acessos. O Crush confirma a pausa em seu histórico, mas
não expõe nele a regra exata que a disparou.

A integração Meta já existe e o bundle público corresponde ao recibo de 16/12.
As prioridades são: retirar dependências de autenticação da primeira renderização
pública; medir chegada e desempenho separadamente de consentimento publicitário;
reconciliar conversões reais, entregues e atribuídas; conferir o objetivo do Crush.

## Evidências verificadas nesta auditoria

| Verificação | Resultado | Limite da evidência |
|---|---|---|
| GET `https://cobudget.app/` | HTTP 200, nenhum redirecionamento | Requisição desta máquina, não simulação de 4G |
| GET `https://cobudget.app/para-casa` | HTTP 200, nenhum redirecionamento | Não é o link completo extraído do anúncio |
| Bundle público `index-CNzNS5gc.js` | 2.796.108 bytes recebidos/decodificados; SHA-256 `db5a40ef2f75a6b9f87cba1a1bfcb945e2503d7e77b47c8ae936dd49d402612b` | Não equivale ao custo de transferência em todas as conexões; compressão/cache variam |
| Comparação com recibo `docs/release-1/meta-public-checks-2026-12-16.json` na raiz do workspace | Mesmo hash do bundle | Não valida a configuração atual dos containers/backend |
| Navegador integrado, página pública | Conteúdo renderizado; preferências de Marketing já habilitadas na sessão; SDK e configuração do dataset `2021779511930150` presentes | Não é uma sessão nova nem o navegador interno do Instagram |
| Console do navegador consultado | Nenhum erro/aviso capturado | Ausência de erros não prova recebimento de eventos |
| Vitest: `MetaPixelService.spec.ts` + `PrivacyControls.spec.ts` | 13 testes aprovados | SDK simulado; não prova entrega à Meta |
| Testes Java tentados | Não executados: Gradle tentou criar lock em `~/.gradle` fora da área permitida | Nenhuma conclusão de aprovação/reprovação do backend nesta execução |

As amostras HTTP tiveram TTFB de aproximadamente 2,5–4,4 segundos. São apenas
observações desta conexão, possivelmente influenciadas por intermediários e cache;
não atribuir esse tempo exclusivamente à Oracle e não tratar como LCP móvel.

## O que a implementação mede

| Etapa | Implementação atual | Lacuna / validação necessária |
|---|---|---|
| Chegada HTTP à landing | Sem painel agregado de acesso HTTP identificado; o admin avisa que o proxy não tem access logging habilitado | Medir respostas, erros e duração sem registrar URLs completas, cookies, IPs ou identificadores de anúncios |
| Landing visível | Não encontrei medição de FCP/LCP ou confirmação independente da renderização pública | Testar em dispositivo real e conexão móvel; distinguir entrega de HTML de página visível |
| `PageView` | Pixel após consentimento explícito de finalidade 5, somente `/`, `/landing`, `/para-casa`, `/para-negocio` | Sem aceitar publicidade, este código não envia PageView; isso é comportamento deliberado |
| `CompleteRegistration` | Disparado em `/login` depois de HTTP 201 no cadastro com senha e com consentimento | Cadastro Google/OAuth não é medido; é preciso o auth distinguir conta criada de login recorrente |
| `StartTrial` | Servidor captura primeiro `TRIAL_STARTED`, exige vínculo de consentimento anterior ao fato | Confirmar evento real, entrega e atribuição no mesmo dataset do conjunto |
| `Purchase` | Servidor captura primeiro `PAYMENT_SUCCEEDED` positivo; ignora fatura zero e renovação | Pagamento gratuito de início de trial não é compra; pagamento futuro pode ficar fora da janela de atribuição |
| Entrega CAPI | Outbox com retry, IDs estáveis e status `PENDING/SENT/FAILED/EXPIRED/CANCELED` | Falta painel de saúde e informação sanitizada da causa de falha |
| Atribuição ao anúncio | Checkout transmite `_fbp`/`_fbc` somente se já existirem e houver consentimento | Não há captura própria de `fbclid`/UTMs consentidos que sobreviva ao fluxo; testar perda após navegação, SDK bloqueado, verificação de email e troca de navegador |

Não forçar PageView antes do consentimento, inventar `_fbc` ou converter um clique,
checkout aberto ou trial gratuito em Purchase para melhorar artificialmente o funil.
Eventos comerciais internos e eventos publicitários têm coberturas diferentes.

## P0 — Primeira renderização pública

`src/main.ts` executa `await restoreSession()` antes de `app.mount('#app')`.
Para visitante sem sessão, isso aguarda `AuthService.bootstrapSession()`.
`src/services/AuthService.ts` usa Axios diretamente, sem timeout local nessa chamada.
Logo, uma resposta lenta da autenticação pode manter a landing vazia e atrasar também
o banner e o Pixel, embora o HTML da landing já tenha retornado HTTP 200.

Além disso, `src/router/index.ts` importa antecipadamente muitas telas privadas.
O bundle principal publicado tem cerca de 2,8 MB. A arquitetura obriga o visitante
do anúncio a baixar/processar componentes que não usa na primeira página.

Correção proposta: renderizar a landing independentemente do bootstrap de sessão,
com restauração compartilhada e sincronizada nos guards das rotas protegidas; limitar
tempo de rede; carregar telas privadas por import dinâmico. Evitar uma mudança que
quebre refresh, login, contexto do workspace ou redirecionamento pós-autenticação.

Aceite: com bootstrap deliberadamente lento/falho em teste, landing e consentimento
aparecem; rotas protegidas continuam aguardando a decisão de autenticação; sem
redirecionamento prematuro ou loop. Medir antes/depois no mesmo perfil móvel.

## P0 — Separar acesso, consentimento e publicidade

Criar contadores operacionais agregados por rota pública, período e status HTTP,
sem IDs persistentes de visitante, IPs, query strings, cookies ou referrer completo.
Requisição de HTML não é pessoa única nem comprovação de renderização: bots,
recarregamentos e prefetch precisam permanecer explicitamente fora dessa equivalência.

Na camada de medição consentida, distinguir carregamento visível, consentimento de
medição, consentimento publicitário, SDK carregado e evento emitido. Não confundir
"emitido pelo navegador" com "recebido pela Meta".

A comparação `PageViews publicitários / cliques` deve ser chamada de cobertura
observada. Só a combinação de desempenho real, erros, acesso e cobertura permite
investigar abandono; 15% isoladamente não comprova indisponibilidade.

## P1 — Fonte de verdade e saúde das conversões

Reaproveitar `/observability/onboarding/funnel` e
`/observability/billing/metrics/funnel`, ambos administrativos. Mostrar cadastros,
testes e primeiros pagantes confirmados independentemente da cobertura da Meta.
Não esperar igualdade entre totais internos e conversões atribuídas à campanha.

Adicionar uma visão administrativa agregada para:

- Fatos de aquisição confirmados no período e elegíveis para marketing.
- Cobertura dos vínculos de consentimento e presença de identificador de clique,
  sem expor seus valores.
- Eventos pendentes, enviados, falhos, expirados e cancelados, por evento.
- Idade da pendência mais antiga e horário da atualização; hoje a outbox não tem
  `sent_at`, por isso não afirmar um horário real de entrega a partir de `occurred_at`.
- Causas sanitizadas de falha: timeout, HTTP 4xx/5xx, código/subcódigo autorizado
  da Meta. Nunca token, payload, corpo de resposta ou dados pessoais nos logs.

Uma confirmação `events_received=1` significa aceitação da API. Atribuição ao anúncio
depende de correspondência e configuração na Meta; aceitação não garante atribuição.

## P1 — Atribuição e cadastro Google

Testar o percurso anúncio → consentimento → cadastro → verificação de email →
checkout → trial, conferindo se `_fbc`/`_fbp` acompanham o vínculo autorizado.
Hoje o frontend apenas lê cookies existentes no checkout; não preserva um contexto
próprio consentido de campanha. Captura futura deve ocorrer somente após autorização,
ter retenção e revogação e nunca criar identificador de clique ausente.

Para OAuth, criar sinal autoritativo no auth de que a conta foi criada. Usar esse sinal
para CompleteRegistration com idempotência; retorno OAuth isolado pode ser login
recorrente e não deve ser contado como cadastro novo.

## P1 — Alinhar o objetivo do teste

O histórico do Crush fornecido pelo usuário diz `purchase optimization`.
A landing pública observada oferece 30 dias gratuitos na primeira assinatura.
Para este teste de aquisição, StartTrial é o candidato mais próximo da oferta;
CompleteRegistration é uma etapa anterior, e Purchase deve continuar significando
primeiro pagamento positivo. A escolha final depende da disponibilidade do evento,
volume real e objetivo de negócio. Não alterar campanha ou orçamento nesta auditoria.

Confirmar que o conjunto usa o dataset `2021779511930150`, o mesmo de Pixel e CAPI.
Comparar período, fuso São Paulo e atraso de atualização iguais nos três painéis.

## Validação de ponta a ponta ainda pendente

1. Obter o destino completo e a configuração real do anúncio/conjunto no Crush/Meta.
2. Abrir pela prévia no Instagram/Facebook em celular com dados móveis; registrar
   tempo até o conteúdo e até a interação, sem clicar no anúncio pago para testes.
3. Sem publicidade aceita: site funcional e sem emissão Meta pelo nosso código.
4. Com publicidade aceita: confirmar PageView em Eventos de Teste do dataset correto.
5. Confirmar cadastro com senha e separar cadastro Google de login.
6. Confirmar trial no histórico interno, outbox e Meta; validar pagamento positivo
   separadamente em ambiente de teste, sem cobranças reais ou eventos falsos no painel.
7. Revogar consentimento: nenhum novo envio autorizado, pendências canceladas.
8. Verificar que teste não deixou `test_event_code` ativo nem contaminou totais reais.
9. Reativação da campanha fica depois da validação, com objetivo/evento coerentes.

## Referências

- Implementação local: `src/main.ts`, `src/router/index.ts`,
  `src/services/MetaPixelService.ts`, `src/services/AuthService.ts` e
  `src/components/compliance/PrivacyControls.vue`.
- Backend: `budget-api/src/main/java/org/budget/application/marketing/` na raiz
  do workspace; migração V42 e recursos administrativos de onboarding/cobrança.
- [Meta — consentimento do Pixel](https://developers.facebook.com/docs/meta-pixel/implementation/gdpr/).
- [Meta — fbp/fbc e ClickID](https://developers.facebook.com/docs/marketing-api/conversions-api/parameters/fbp-and-fbc/).
- [Meta — envio e verificação da API de Conversões](https://developers.facebook.com/docs/marketing-api/conversions-api/using-the-api/).
- [Iubenda — configuração e callbacks](https://www.iubenda.com/en/help/1205-how-to-configure-your-cookie-solution-advanced-guide/).
