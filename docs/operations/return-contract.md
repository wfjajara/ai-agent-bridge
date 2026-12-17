# Canal 2 return contract (ORCA_LOCAL) - GPT <-> AIO Agent Bridge

Versao: 1.0 (G3, 2026-12-16)

Este documento descreve o contrato de retorno direto do canal 2
(`destination: ORCA_LOCAL`), implementado em
`src/contracts/returnContract.js` e `scripts/return-result.mjs`.

## Estados de retorno

| Estado | Origem na maquina de estados | Significado |
|--------|------------------------------|-------------|
| RECEIVED | CREATED | Task aceita e persistida localmente. |
| CLAIMED | AUTHORIZED | Task aprovada pela policy, aguardando execucao. |
| RUNNING | RUNNING | Runner em execucao. |
| SUCCEEDED | COMPLETED | Execucao concluida com sucesso. |
| FAILED | FAILED / CANCELLED / REJECTED | Execucao falhou, foi cancelada ou rejeitada pela policy. |
| UNKNOWN | TIMEOUT / UNKNOWN | Desfecho incerto; investigar, nunca reexecutar cegamente. |
| VERIFIED | (consumidor do retorno) | Retorno confirmado pelo GPT (callback aceito). |

## Envelope de retorno

```json
{
  "return_version": "1.0",
  "task_id": "<id>",
  "correlation_id": "<correlation_id>",
  "destination": "ORCA_LOCAL",
  "status": "SUCCEEDED",
  "idempotency_key": "<key|null>",
  "result": {
    "status": "succeeded",
    "exit_code": 0,
    "session_id": "<id|null>",
    "started_at": "<iso>",
    "finished_at": "<iso>",
    "error": null,
    "output": "<texto redactado>"
  },
  "at": "<iso>"
}
```

## Emissao

```
node scripts/return-result.mjs <taskId>
```

- Le task e resultado do store local (`BRIDGE_DATA_DIR`, default `.bridge-data`).
- Grava evento append-only em `<dataDir>/channel-events.jsonl` (`channel: "orca_local"`).
- Se `BRIDGE_RETURN_URL` estiver definido, faz POST do envelope; quando
  `BRIDGE_RETURN_SECRET` existe, assina com HMAC-SHA256 no esquema
  `"<timestamp>.<deliveryId>.<body>"` (headers `X-Bridge-Timestamp`,
  `X-Bridge-Delivery-Id`, `X-Bridge-Signature: sha256=<hex>`).

## Recepcao de entrada (canal 2)

```
BRIDGE_RECEIVE_SECRET=<secret> node scripts/receive-gpt-task.mjs
```

- Servidor HTTP loopback-only (`127.0.0.1:8787` por default); `POST /tasks`.
- Verifica HMAC-SHA256, janela de timestamp de 300s e `X-Bridge-Delivery-Id`.
- Aceita apenas `destination: ORCA_LOCAL` (422 para qualquer outro destino).
- Idempotencia por `idempotency_key`: task existente responde 200
  `idempotent: true` sem reexecutar.
- Submete via `TaskService.submit` (policy -> AUTHORIZED/REJECTED).
