# Pendências anteriores aos ajustes de marketing

20/12/2026 · Estado preservado da árvore de trabalho.

Os commits de marketing não incluem as alterações de infraestrutura listadas abaixo.
A comparação usa `release/oracle-2026-12-15` em cada repositório. A presença nessa release
não identifica por si só uma imagem em produção; os cinco arquivos estruturais do auth
(AuthServer, SecurityConfig, OutboxDispatcherService, AuthSchedulingConfiguration e SigningKeyLoader)
também foram conferidos por hash com os fontes preservados na Oracle.

O auth publicado nesta tarefa usa a base de recuperação mais o commit do recibo OAuth.
As branches de trabalho e as alterações anteriores permanecem intactas.

## budget-api

| Arquivo pendente na branch de trabalho | Igual à release de recuperação? |
|---|---|
| `deploy/oracle/.env.example` | Sim |
| `deploy/oracle/.gitignore` | Sim |
| `deploy/oracle/AUTOMACAO.md` | Sim |
| `deploy/oracle/Caddyfile` | Sim |
| `deploy/oracle/INVENTARIO-BANCOS.md` | Sim |
| `deploy/oracle/PLANO-WEBHOOK-STRIPE.md` | Sim |
| `deploy/oracle/README.md` | Sim |
| `deploy/oracle/VARIABLES.md` | Sim |
| `deploy/oracle/compose.yaml` | Sim |
| `deploy/oracle/env/auth-server.env.example` | Sim |
| `deploy/oracle/scripts/install-packages.sh` | Sim |
| `deploy/oracle/scripts/setup.py` | Sim |
| `deploy/oracle/tests/test_setup.py` | Sim |
| `deploy/oracle/ACESSO-MANUAL-ORACLE.md` | Sim |
| `deploy/oracle/Abrir-Testes-Oracle.command` | Sim |
| `deploy/oracle/BACKUP-EXTERNO.md` | Sim |
| `deploy/oracle/BANCOS-REDE-TESTES.md` | Sim |
| `deploy/oracle/BILLING-CALLBACK.md` | Sim |
| `deploy/oracle/Caddyfile.api` | Sim |
| `deploy/oracle/Caddyfile.core` | Sim |
| `deploy/oracle/Caddyfile.origin` | Sim |
| `deploy/oracle/Caddyfile.preview` | Sim |
| `deploy/oracle/Caddyfile.security` | Sim |
| `deploy/oracle/IMPORTAR-VARIAVEIS.md` | Sim |
| `deploy/oracle/INTEGRACAO-CORE.md` | Sim |
| `deploy/oracle/MIGRACAO-IA-REDIS.md` | Sim |
| `deploy/oracle/MIGRACAO-PAYMENT.md` | Sim |
| `deploy/oracle/PERSISTENCIA-AUTH.md` | Sim |
| `deploy/oracle/POSTGRESQL-18.md` | Sim |
| `deploy/oracle/PRESERVAR-DADOS.md` | Sim |
| `deploy/oracle/PRODUCAO-2026-12-15.json` | Sim |
| `deploy/oracle/PROTECAO-ROTAS.md` | Sim |
| `deploy/oracle/Parar-Testes-Oracle.command` | Sim |
| `deploy/oracle/RELEASE-CONSOLIDADA.md` | Sim |
| `deploy/oracle/RELEASE-ORACLE-2026-12-15.json` | Sim |
| `deploy/oracle/RELEASE-STRIPE-2026-12-15.md` | Não consta |
| `deploy/oracle/REPRODUZIR-PRODUCAO.md` | Sim |
| `deploy/oracle/ROTEAMENTO-API.md` | Sim |
| `deploy/oracle/SUBIDA-CLOSING.md` | Sim |
| `deploy/oracle/SUBIDA-CORE.md` | Sim |
| `deploy/oracle/VIRADA-BUDGET-AUTH.md` | Sim |
| `deploy/oracle/compose.closing.yaml` | Sim |
| `deploy/oracle/compose.core.yaml` | Sim |
| `deploy/oracle/compose.frozen-2026-12-15.yaml` | Sim |
| `deploy/oracle/compose.origin.yaml` | Sim |
| `deploy/oracle/compose.payment.yaml` | Sim |
| `deploy/oracle/compose.preview.yaml` | Sim |
| `deploy/oracle/preview/index.html` | Sim |
| `deploy/oracle/scripts/apply_aws_route.py` | Sim |
| `deploy/oracle/scripts/auth_clone_smoke.py` | Sim |
| `deploy/oracle/scripts/configure_ai_redis.py` | Sim |
| `deploy/oracle/scripts/configure_billing_callback.py` | Sim |
| `deploy/oracle/scripts/configure_closing.py` | Sim |
| `deploy/oracle/scripts/configure_core.py` | Sim |
| `deploy/oracle/scripts/core_integration_client.py` | Sim |
| `deploy/oracle/scripts/core_logs.py` | Sim |
| `deploy/oracle/scripts/cutover_payment_oracle.py` | Sim |
| `deploy/oracle/scripts/deploy_ai_oracle_redis.py` | Sim |
| `deploy/oracle/scripts/deploy_payment_dispatcher.py` | Sim |
| `deploy/oracle/scripts/final_import.py` | Sim |
| `deploy/oracle/scripts/finish_billing_route.py` | Sim |
| `deploy/oracle/scripts/mac_backup.py` | Sim |
| `deploy/oracle/scripts/oracle_backup.py` | Sim |
| `deploy/oracle/scripts/oracle_preview.py` | Sim |
| `deploy/oracle/scripts/prepare_auth_persistence.py` | Sim |
| `deploy/oracle/scripts/prepare_aws_route.py` | Sim |
| `deploy/oracle/scripts/prepare_payment_edge.py` | Sim |
| `deploy/oracle/scripts/prepare_payment_oracle.py` | Sim |
| `deploy/oracle/scripts/prepare_payment_release.py` | Sim |
| `deploy/oracle/scripts/prepare_pg18.py` | Sim |
| `deploy/oracle/scripts/prepare_preview.py` | Sim |
| `deploy/oracle/scripts/prepare_recovery.py` | Sim |
| `deploy/oracle/scripts/private_network.py` | Sim |
| `deploy/oracle/scripts/production_bundle.py` | Sim |
| `deploy/oracle/scripts/promote_payment_oracle.py` | Sim |
| `deploy/oracle/scripts/promote_pg18.py` | Sim |
| `deploy/oracle/scripts/railway_env.py` | Sim |
| `deploy/oracle/scripts/railway_source.py` | Sim |
| `deploy/oracle/scripts/rehearse_source.py` | Sim |
| `deploy/oracle/scripts/restart_session_client.py` | Sim |
| `deploy/oracle/scripts/restore_ai_volume.py` | Sim |
| `deploy/oracle/scripts/resume_oracle_jobs.py` | Sim |
| `deploy/oracle/scripts/run_budget_auth_cutover.py` | Sim |
| `deploy/oracle/scripts/stage_final_import.py` | Sim |
| `deploy/oracle/scripts/stage_payment_oracle.py` | Sim |
| `deploy/oracle/scripts/stage_source_rehearsal.py` | Sim |
| `deploy/oracle/scripts/test_auth_restart.py` | Sim |
| `deploy/oracle/scripts/test_billing_callback.py` | Sim |
| `deploy/oracle/scripts/test_core_integration.py` | Sim |
| `deploy/oracle/scripts/test_databases.py` | Sim |
| `deploy/oracle/scripts/test_payment_dispatch.py` | Sim |
| `deploy/oracle/scripts/test_public_login.py` | Sim |
| `deploy/oracle/scripts/verify_ai_oracle_redis.py` | Sim |
| `deploy/oracle/scripts/verify_budget_schema.py` | Sim |
| `deploy/oracle/scripts/verify_edge.py` | Sim |
| `deploy/oracle/scripts/verify_stripe_pricing.py` | Não consta |
| `deploy/oracle/target.example.json` | Sim |
| `deploy/oracle/tests/test_ai_redis_acl.py` | Sim |
| `deploy/oracle/tests/test_auth_persistence.py` | Sim |
| `deploy/oracle/tests/test_backup.py` | Sim |
| `deploy/oracle/tests/test_closing_config.py` | Sim |
| `deploy/oracle/tests/test_configure_core.py` | Sim |
| `deploy/oracle/tests/test_core_logs.py` | Sim |
| `deploy/oracle/tests/test_final_import.py` | Sim |
| `deploy/oracle/tests/test_oracle_preview.py` | Sim |
| `deploy/oracle/tests/test_payment_rehearsal.py` | Sim |
| `deploy/oracle/tests/test_private_network.py` | Sim |
| `deploy/oracle/tests/test_railway_env.py` | Sim |
| `deploy/oracle/tests/test_release_recovery.py` | Sim |

109 arquivos pendentes na árvore de trabalho; 107 iguais à release de recuperação.

## auth

| Arquivo pendente na branch de trabalho | Igual à release de recuperação? |
|---|---|
| `src/main/java/com/lesmonades/auth/AuthServer.java` | Sim |
| `src/main/java/com/lesmonades/auth/infrastructure/config/SecurityConfig.java` | Sim |
| `src/main/java/com/lesmonades/auth/infrastructure/messaging/OutboxDispatcherService.java` | Sim |
| `src/main/java/com/lesmonades/auth/infrastructure/config/AuthSchedulingConfiguration.java` | Sim |
| `src/main/java/com/lesmonades/auth/infrastructure/security/SigningKeyLoader.java` | Sim |
| `src/main/java/com/lesmonades/auth/tools/DispatchUserCreatedOnce.java` | Sim |
| `src/test/java/com/lesmonades/auth/infrastructure/config/AuthSchedulingConfigurationTest.java` | Sim |
| `src/test/java/com/lesmonades/auth/infrastructure/messaging/OutboxDispatcherServiceTest.java` | Sim |
| `src/test/java/com/lesmonades/auth/infrastructure/security/SigningKeyLoaderTest.java` | Sim |
| `src/test/java/com/lesmonades/auth/tools/DispatchUserCreatedOnceTest.java` | Sim |

10 arquivos pendentes na árvore de trabalho; 10 iguais à release de recuperação.
