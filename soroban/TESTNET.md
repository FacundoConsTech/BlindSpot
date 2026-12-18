# Bóveda de pagos por etapa en testnet

Contrato `boveda-hitos` desplegado en **Stellar testnet**. Todo es de prueba: XLM de testnet, sin valor.
La sección Bóveda de la app lee este contrato en vivo (`/api/boveda`).

- **Contrato (versión 2, 2026-12-18):** [`CCDXLK56AVB2NBLIEO7SUVYPZOKMHOGNQMMNC4QKIXDYV2UALDVHQOAG`](https://stellar.expert/explorer/testnet/contract/CCDXLK56AVB2NBLIEO7SUVYPZOKMHOGNQMMNC4QKIXDYV2UALDVHQOAG). Suma cuotas (`depositar_cuota`) y liberación parcial (`liberar_parcial`).
- **Token:** XLM nativo (`CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`)

## Cuentas de la demo

| Rol | Dirección pública |
|---|---|
| Comprador | `GBX6A277JEJHHVQC5KTWU6LHJ4I36H4TEDD5NW6SJ4C45RDYLVHCJJQG` |
| Constructora | `GDS5MXNC77W22YCHYCH6JT3OZT6G3YKWFLOIK4RNJ5RAR2YPOM5IDOOR` |
| Verificador (agente Blind Spot) | `GDFQSURNVDH72S6SG6FSUN7M2J7SVU6QXUDBIJFCAO672ROSZZI4XT6F` |

## Transacciones (versión 2)

| Paso | Quién firma | Transacción |
|---|---|---|
| Subida del código | Comprador | [d9ad…1447](https://stellar.expert/explorer/testnet/tx/d9ad05f5b9012404afb4da576fe1304a303880bec0bd0c109491924002f31447) |
| Despliegue | Comprador | [0d5e…ec46](https://stellar.expert/explorer/testnet/tx/0d5e70d9ffed161ef4795890dcdb0ba01dca530a60b8654feef999674785ec46) |
| `agregar_hito` 0 · Estructura: primera losa · 100 XLM | Comprador | [2eff…59a2](https://stellar.expert/explorer/testnet/tx/2effcc076fb0bbbf319886fca4290ea92b967ce3a7e116f6f470daebf35659a2) |
| `agregar_hito` 1 · Mampostería planta baja · 60 XLM | Comprador | [de71…85dd](https://stellar.expert/explorer/testnet/tx/de71c11a97a80184798690e10e198ef4d3137e71c6514aa98a1b9cbf869185dd) |
| `depositar_cuota` 1 · cuota de 20 XLM | Comprador | [158e…d454](https://stellar.expert/explorer/testnet/tx/158e42a1e875ade41f64ab956a8a2ca41e1cf43302aa923a9c9adfde9f46d454) |
| `depositar_cuota` 1 · otra cuota de 20 XLM (van 40 de 60) | Comprador | [e330…39ea](https://stellar.expert/explorer/testnet/tx/e330fe17b6deb3721f08a20bdd99874d4ad16acbe3333ca5b4d6d176d3c739ea) |
| `depositar` 0 · los 100 XLM quedan retenidos | Comprador | [ece9…eef7](https://stellar.expert/explorer/testnet/tx/ece9c3d7675c4697f92e9d05bac7de81dca2994625ebde4ab1d2cbe5186beef7) |
| `liberar_parcial` 0 · la cámara ve avance parcial (foto del 2026-02-10): 40 XLM a la constructora | Verificador | [db2d…5cff](https://stellar.expert/explorer/testnet/tx/db2da376e66c0586ee9fb09f5eaf876fa4354b416dcb4e71b8a0ec7742815cff) |
| `confirmar_hito` 0 · la cámara confirma la etapa (foto del 2026-04-28): los 60 XLM restantes | Verificador | [312d…b287](https://stellar.expert/explorer/testnet/tx/312db7e64dbae53bbe48030e17132bf6905979b4952f1d6e579bf3a072dbb287) |
| `agregar_hito` 2 · Instalaciones planta baja · 30 XLM, vence en un minuto | Comprador | [ac3b…5d81](https://stellar.expert/explorer/testnet/tx/ac3b35fc1515d51e319650fd196f17f616ea021fc73f4ed394e5d8f07bea5d81) |
| `depositar_cuota` 2 · cuota de 10 XLM | Comprador | [6d96…1d18](https://stellar.expert/explorer/testnet/tx/6d963d79d370b4c68b3eae7a5ac45b93287ed845bbbdd130f2919d1378941d18) |
| `reclamar` 2 · venció sin avance: los 10 XLM de la cuota vuelven al comprador | Comprador | [7e26…1e71](https://stellar.expert/explorer/testnet/tx/7e260758dd2b890522e2d89aa348703f52c10f45298a92f1d295c6b8f9191e71) |

Si stellar.expert no muestra una transacción, se puede ver con su hash en [Stellar Lab](https://lab.stellar.org): red **Testnet** → *Transactions* → *Transaction dashboard*.

La evidencia es el SHA-256 de cada foto de la cámara. Cualquiera puede recalcularlo y comparar (lo verifica también `lib/boveda.test.ts`):

| Foto | SHA-256 |
|---|---|
| [`public/obra/2026-02-10.jpeg`](../public/obra/2026-02-10.jpeg) | `beade57efd111acef17f92e088393bf5a2c9637a0fe6bc594d35befa76d83b88` |
| [`public/obra/2026-04-28.jpeg`](../public/obra/2026-04-28.jpeg) | `2e717369ff3c4b135735866001bf185f2583542d8c0ca7bad8596529e78272fc` |

## Probarlo con Stellar CLI

```bash
stellar contract invoke --id CCDXLK56AVB2NBLIEO7SUVYPZOKMHOGNQMMNC4QKIXDYV2UALDVHQOAG \
  --network testnet --source <tu-cuenta> -- hitos
```

## Versión 1 (2026-12-17)

Primera versión, sin cuotas ni liberación parcial: [`CADYJX2R3Z5VVQFNAASYQCWOVBGXN3ZRKKMVECRWQRJ2KCOHOUPJK2GX`](https://stellar.expert/explorer/testnet/contract/CADYJX2R3Z5VVQFNAASYQCWOVBGXN3ZRKKMVECRWQRJ2KCOHOUPJK2GX).

### Transacciones

| Paso | Quién firma | Transacción |
|---|---|---|
| Despliegue | Comprador | [5912…3b99](https://stellar.expert/explorer/testnet/tx/59120878caaf7acc76992113e7a37c73188ff0b2e7ad6d71eaec3f3fe0223b99) |
| `agregar_hito` 0 · Estructura: primera losa · 100 XLM | Comprador | [7636…ce15](https://stellar.expert/explorer/testnet/tx/76362843fdad29eeb13ef39126d1dc02e21571bf33df46bab021c1d19cd7ce15) |
| `agregar_hito` 1 · Mampostería planta baja · 50 XLM | Comprador | [ab8d…49e7](https://stellar.expert/explorer/testnet/tx/ab8d211734346683464797ac18936b1ba473788ed462bf8a2f9e73cda26449e7) |
| `depositar` 0 · los 100 XLM quedan retenidos | Comprador | [d1da…0bed](https://stellar.expert/explorer/testnet/tx/d1da739df8a460d6b29271e162ed1cb7a171bddb5245edf2a530c8cbe2bd0bed) |
| `depositar` 1 · los 50 XLM quedan retenidos | Comprador | [09cf…9188](https://stellar.expert/explorer/testnet/tx/09cf64bcc3346736066a3427790e6cee7bb43880a1af9fff740e979da3f09188) |
| `confirmar_hito` 0 · libera 100 XLM a la constructora | Verificador | [f646…784b](https://stellar.expert/explorer/testnet/tx/f6467c79976923adee2256b0ada3ee3a398a9ba6dae23f8a863024919ff0784b) |
| `reclamar` 1 · la etapa venció sin avance: los 50 XLM vuelven al comprador | Comprador | [36cc…c01](https://stellar.expert/explorer/testnet/tx/36cc2c3352c2f6324cd89d2ef53b1c3caef17af56df4b901618043ea775ccc01) |

