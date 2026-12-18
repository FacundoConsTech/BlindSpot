# blind·spot

**Tu inversión en pozo, vista por una cámara y no por el reel de la constructora.**

![Chat de Blind Spot respondiendo cómo viene la obra, con la foto de la cámara y el cronograma del boleto](docs/img/chat-respuesta.png)

## El problema

Comprar en pozo hoy funciona a pura confianza. Pagás durante meses o años y lo único que ves del avance es lo que la constructora decide mostrar. Cuando una obra se frena, el comprador se entera tarde, y para entonces ya pagó.

## Qué hace

1. **Una cámara fija en la obra** saca fotos sola, todos los días. Nadie sube fotos a mano: ni el comprador ni la constructora. La constructora no tiene acceso a la app; si pudiera cargar contenido, la app perdería sentido.
2. **Un agente de IA** lee cada foto, la compara con el cronograma del boleto y marca qué avanzó y qué hito está atrasado. El estado de cada hito lo calcula una regla fija, no el modelo.
3. **Le preguntás a tu obra** en un chat: "¿cómo viene?", "¿estamos atrasados respecto del boleto?". Te responde citando la foto que lo prueba.
4. **Bóveda de hitos en Stellar.** El pago de cada hito queda retenido en un contrato inteligente y solo se libera a la constructora cuando el agente lo confirma con la foto de la cámara. Si el hito vence sin evidencia, la plata vuelve al comprador.

![Sección Obra: avance del cronograma, hitos vencidos, última foto de la cámara y entrega prometida](docs/img/obra.png)

## Cómo funciona la bóveda

```mermaid
sequenceDiagram
    participant C as Comprador
    participant B as Bóveda (contrato Soroban)
    participant A as Agente Blind Spot
    participant K as Constructora
    C->>B: agregar_hito(nombre, monto, vence)
    C->>B: depositar(hito)
    Note over B: La plata queda retenida
    A->>A: La cámara saca la foto y el agente la lee
    alt El hito se cumplió
        A->>B: confirmar_hito(hito, hash de la foto)
        B->>K: Transfiere el monto
    else Venció sin evidencia
        C->>B: reclamar(hito)
        B->>C: Devuelve el monto
    end
```

| Función | Quién firma | Qué hace |
|---|---|---|
| `agregar_hito` | Comprador | Carga un hito del boleto: nombre, monto y vencimiento |
| `depositar` | Comprador | Deposita el monto del hito; queda retenido en el contrato |
| `confirmar_hito` | Verificador (el agente) | Registra el hash SHA-256 de la foto que prueba el hito y libera la plata a la constructora |
| `reclamar` | Comprador | Si el hito venció sin evidencia, recupera lo depositado |
| `hito`, `hitos`, `partes` | Nadie (lectura) | Estado de un hito, de todos, y quiénes participan |

La constructora no firma nada: solo recibe. Código y tests en [`soroban/contracts/boveda-hitos`](soroban/contracts/boveda-hitos).

## Qué lanzamos el domingo 20 de diciembre

Para Ship It Argentina (BAF × Stellar):

- La app publicada en una URL abierta, con el recorrido guiado, el chat y la sección Obra.
- La bóveda de hitos desplegada en testnet, con el depósito, la confirmación del agente y el reclamo probados con transacciones reales.
- Entrar con una billetera Freighter y ver, en una pantalla de Pagos, el estado de cada hito y la foto que lo liberó.
- Un video corto que lo muestra funcionando.

## Probalo

- **App:** https://blind-spot-three-roan.vercel.app (modo demo: obra y fotos ficticias)
- **Contrato en testnet:** [`CADYJX2R…K2GX`](https://stellar.expert/explorer/testnet/contract/CADYJX2R3Z5VVQFNAASYQCWOVBGXN3ZRKKMVECRWQRJ2KCOHOUPJK2GX). Una etapa ya se liberó con la foto de la cámara y otra, vencida sin avance, se le devolvió al comprador: [transacciones y cuentas de la demo](soroban/TESTNET.md).
- **Qué dijeron quienes lo probaron:** [issue #1](https://github.com/FacundoConsTech/BlindSpot/issues/1), con los cambios que salieron de ahí.

### En tu compu

Web (sin API key corre en **modo demo**, con respuestas armadas a partir de los datos del proyecto):

```bash
npm install
cp .env.example .env.local   # opcional: ANTHROPIC_API_KEY para usar el agente real
npm run dev
```

- Chat: http://localhost:3000
- Obra (cámara y cronograma): http://localhost:3000/obra

Contrato (necesita Rust con el target `wasm32v1-none` y [Stellar CLI](https://developers.stellar.org/docs/tools/cli)):

```bash
cd soroban
cargo test               # tests del contrato
stellar contract build   # compila a WebAssembly
```

## Stack

Next.js (App Router) · TypeScript · Tailwind · Claude (`claude-opus-5-5`) · Zod · Soroban (Rust) sobre Stellar.

Más detalle: [LOCAL.md](LOCAL.md) (entorno local) · [DEPLOY.md](DEPLOY.md) (Vercel).

## Origen

Nació en la hackatón Shippear #3 (Rosario, octubre de 2026), con el equipo original ([shippear-v3/blind-spot](https://github.com/shippear-v3/blind-spot)). Este repo sigue el proyecto: interfaz tipo chat, cámara como única evidencia y la bóveda de pagos por etapa en Stellar.

---

La obra, la constructora, las direcciones y las fotos son ficticias (las fotos están generadas con IA). El contrato corre en testnet, sin plata real. No es asesoramiento legal ni financiero.
