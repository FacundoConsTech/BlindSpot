# Bóveda de hitos en testnet

Contrato `boveda-hitos` desplegado en **Stellar testnet** el 2026-12-17. Todo es de prueba: XLM de testnet, sin valor.

- **Contrato:** [`CADYJX2R3Z5VVQFNAASYQCWOVBGXN3ZRKKMVECRWQRJ2KCOHOUPJK2GX`](https://stellar.expert/explorer/testnet/contract/CADYJX2R3Z5VVQFNAASYQCWOVBGXN3ZRKKMVECRWQRJ2KCOHOUPJK2GX)
- **Token:** XLM nativo (`CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`)

## Cuentas de la demo

| Rol | Dirección pública |
|---|---|
| Comprador | `GBX6A277JEJHHVQC5KTWU6LHJ4I36H4TEDD5NW6SJ4C45RDYLVHCJJQG` |
| Constructora | `GDS5MXNC77W22YCHYCH6JT3OZT6G3YKWFLOIK4RNJ5RAR2YPOM5IDOOR` |
| Verificador (agente Blind Spot) | `GDFQSURNVDH72S6SG6FSUN7M2J7SVU6QXUDBIJFCAO672ROSZZI4XT6F` |

## Transacciones

| Paso | Quién firma | Transacción |
|---|---|---|
| Despliegue | Comprador | [5912…3b99](https://stellar.expert/explorer/testnet/tx/59120878caaf7acc76992113e7a37c73188ff0b2e7ad6d71eaec3f3fe0223b99) |
| `agregar_hito` 0 · Estructura: primera losa · 100 XLM | Comprador | [7636…ce15](https://stellar.expert/explorer/testnet/tx/76362843fdad29eeb13ef39126d1dc02e21571bf33df46bab021c1d19cd7ce15) |
| `agregar_hito` 1 · Mampostería planta baja · 50 XLM | Comprador | [ab8d…49e7](https://stellar.expert/explorer/testnet/tx/ab8d211734346683464797ac18936b1ba473788ed462bf8a2f9e73cda26449e7) |
| `depositar` 0 · los 100 XLM quedan retenidos | Comprador | [d1da…0bed](https://stellar.expert/explorer/testnet/tx/d1da739df8a460d6b29271e162ed1cb7a171bddb5245edf2a530c8cbe2bd0bed) |
| `depositar` 1 · los 50 XLM quedan retenidos | Comprador | [09cf…9188](https://stellar.expert/explorer/testnet/tx/09cf64bcc3346736066a3427790e6cee7bb43880a1af9fff740e979da3f09188) |
| `confirmar_hito` 0 · libera 100 XLM a la constructora | Verificador | [f646…784b](https://stellar.expert/explorer/testnet/tx/f6467c79976923adee2256b0ada3ee3a398a9ba6dae23f8a863024919ff0784b) |
| `reclamar` 1 · la etapa venció sin avance: los 50 XLM vuelven al comprador | Comprador | [36cc…c01](https://stellar.expert/explorer/testnet/tx/36cc2c3352c2f6324cd89d2ef53b1c3caef17af56df4b901618043ea775ccc01) |

Si stellar.expert no muestra una transacción, se puede ver con su hash en [Stellar Lab](https://lab.stellar.org): red **Testnet** → *Transactions* → *Transaction dashboard*.

La evidencia de la etapa 0 es el SHA-256 de la foto de la cámara del 2026-04-28 ([`public/obra/2026-04-28.jpeg`](../public/obra/2026-04-28.jpeg)):
`2e717369ff3c4b135735866001bf185f2583542d8c0ca7bad8596529e78272fc`. Cualquiera puede recalcularlo y comparar.

## Probarlo con Stellar CLI

```bash
stellar contract invoke --id CADYJX2R3Z5VVQFNAASYQCWOVBGXN3ZRKKMVECRWQRJ2KCOHOUPJK2GX \
  --network testnet --source <tu-cuenta> -- hitos
```
