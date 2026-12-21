# Publicação do monitoramento e fluidez

20/12/2026 · America/Sao_Paulo · publicação concluída na Oracle.

> Consolidação posterior do workspace: o payment foi atualizado e as pendências anteriores foram commitadas. Veja [CONSOLIDACAO-2026-12-20.md](../../../budget-api/deploy/oracle/CONSOLIDACAO-2026-12-20.md). O recibo desta página preserva o estado da publicação inicial de marketing.


## Resultado

- Frontend, budget-api, auth e coletor operacional atualizados, com backup criptografado
  verificado antes da publicação. V43 aplicada com sucesso.
- Chave do auth e configurações privadas preservadas. Payment e closing mantiveram
  as imagens anteriores. Os anúncios não foram reativados por esta operação.
- O primeiro check público identificou que o Nginx não comprimia respostas com Via.
  A correção `gzip_proxied any` foi testada em container descartável e publicada
  apenas no frontend. O gzip pelo domínio público e hash do JS foram confirmados.
- A preferência de consentimento já salva é amostrada em cada rota pública.
  Recusa explícita é registrada como recusada, não desconhecida.
- 139 testes automatizados relevantes passaram. SQL/PostgreSQL, Nginx, build e
  navegador público foram verificados; os ajustes finais exigiram somente nova
  suíte frontend (72 testes), build e teste de gzip com Via.

## Fontes de aplicação publicados

| Componente | Commit do código publicado |
|---|---|
| budget-app | be8e07a8b5f252dc13fb992ed117acb1aa9f9875 |
| budget-api | 6b48f84e98b2316dc2badff4e646948f4a4a859b |
| auth | becaf82bc5e0e61f31135d19ca0c2829060738f3 |
| cobudget-admin | cfa012c984a7fcf16abbfa9cb0bc6bb98fbc33b6 |

Branches de release: `release/marketing-monitoring-2026-12-20` nos quatro repositórios.
O snapshot auth combina a base Oracle de recuperação com o commit d03a04a do recibo OAuth.
Commits posteriores de documentação não mudam esses artefatos de aplicação.

## Verificação real

O domínio público respondeu 200 para raiz, landing, Casa, Negócio e login, e para
as quatro fotos WebP. O JS servido coincide por hash com o artefato local; responde
com gzip e cache imutável. HTML responde com no-cache.
Resumo administrativo e recibo OAuth sem autenticação responderam 401; sinais
inválidos foram rejeitados com 400. Os sinais de renderização, FCP/LCP e publicidade
recusada foram observados no banco, inclusive em Casa. O coletor retorna os logs
HTTP agregados; o manifesto guarda contagens e limites da amostra.

Admin continua local em `http://127.0.0.1:5176/marketing`, com os túneis e token ADMIN
já usados pelo projeto. O coletor permanece em loopback na Oracle.

## Operação e reversão

A definição ativa soma, nesta ordem, `compose.core.yaml`, `compose.payment.yaml`,
`compose.stripe-pricing.yaml`, `compose.meta-tracking.yaml` e
`compose.marketing-monitoring.yaml`. Não omitir o último override em operações futuras.

Recibos/manifests privados estão no deployment root da Oracle, em
`imports/marketing-monitoring-20261220/` e `imports/marketing-monitoring-final-20261220/`.
As imagens anteriores foram preservadas em tags `before-monitoring-20261220`.
O primeiro estágio tem `rollback.yaml`; a correção final tem `before-compose.yaml`.
Reverter aplicações preserva V43. Não remover tabela/colunas para fazer rollback.
O coletor anterior continua em `/opt/cobudget-ops/previous-release`.

## Pendências externas

A integração CAPI permanece habilitada, sem código de teste, no dataset
2021779511930150. Aceitação técnica da API e emissão pelo navegador não provam
atribuição a anúncio. Ainda falta confirmar eventos no Gerenciador de Eventos,
o objetivo de otimização do Crush e a navegação real dentro do Instagram/Facebook
em dados móveis. Nenhuma conversão fictícia foi produzida.

Detalhes e IDs imutáveis: [publicacao-monitoramento-2026-12-20.json](publicacao-monitoramento-2026-12-20.json).
Pendências anteriores preservadas: [pendencias-anteriores-publicacao-2026-12-20.md](pendencias-anteriores-publicacao-2026-12-20.md).
