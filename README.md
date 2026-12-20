# blind·spot

**Tu inversión en pozo, vista por una cámara y no por el reel de la constructora.**

**[Abrir la demo](https://blind-spot-three-roan.vercel.app)** · sin cuenta ni instalación · obra y fotos ficticias · contrato real en Stellar testnet

![Chat de Blind Spot respondiendo cómo viene la obra, con la foto de la cámara y el cronograma del boleto](docs/img/chat-respuesta.png)

## El problema

Comprar en pozo hoy funciona a pura confianza. Pagás durante meses o años y lo único que ves del avance es lo que la constructora decide mostrar. Cuando una obra se frena, el comprador se entera tarde, y para entonces ya pagó.

## Qué hace

1. **Una cámara fija en la obra** saca fotos sola, todos los días. Nadie sube fotos a mano: ni el comprador ni la constructora. La constructora no tiene acceso a la app; si pudiera cargar contenido, la app perdería sentido. Ve lo exterior: excavación, estructura y fachada.
2. **Un recorrido 360 por dentro** cubre lo que la cámara fija no puede ver, como las instalaciones. Lo hace un veedor independiente, nunca la constructora, por puntos obligatorios y antes de que se tape. *En desarrollo: hoy la sección Obra muestra un ejemplo dibujado; todavía no hay recorridos reales.*
3. **Un agente de IA** lee cada foto, la compara con el cronograma del boleto y marca qué avanzó y qué etapa está atrasada. El estado de cada etapa lo calcula una regla fija, no el modelo.
4. **Le preguntás a tu obra** en un chat: "¿cómo viene?", "¿estamos atrasados respecto del boleto?", "¿cuánto pagué y cuánto sigue retenido?". Te responde citando la foto que lo prueba o leyendo el contrato.
5. **Bóveda de pagos en Stellar.** El pago de cada etapa queda retenido en un contrato inteligente y solo se libera a la constructora cuando el agente lo confirma con la foto de la cámara. Como en una compra en pozo, se puede pagar en cuotas, y si la cámara ve avance parcial el agente libera una parte. Si la etapa vence sin avance, lo retenido vuelve al comprador. La sección **Bóveda** muestra el contrato en vivo y con qué se confirma cada etapa: cámara fija, recorrido 360 o las dos.

## Cómo se usa

1. **Entrá a la [demo](https://blind-spot-three-roan.vercel.app).** La portada explica en ocho pasos cómo una foto de la cámara termina liberando un pago.
2. **Preguntale algo a la obra.** Hay seis preguntas sugeridas, o escribí la tuya.
3. **Abrí [Obra](https://blind-spot-three-roan.vercel.app/obra)** y alterná entre la cámara fija, el recorrido 360 (se mira arrastrando) y el cronograma.

   ![Sección Obra, vista Recorrido 360: el interior de la cocina con las cañerías marcadas, un dibujo de ejemplo](docs/img/recorrido-360.jpg)

4. **Abrí [Bóveda](https://blind-spot-three-roan.vercel.app/boveda)** para ver cuánto se pagó, cuánto sigue retenido y cuánto volvió. Cada movimiento enlaza a su transacción en Stellar, y podés comprobar que la foto que liberó un pago es la registrada en el contrato.

   ![Sección Bóveda: lo pagado, lo retenido, lo que falta y lo devuelto, con el detalle de cada etapa](docs/img/boveda.jpg)

## Cómo funciona la bóveda

```mermaid
sequenceDiagram
    participant C as Comprador
    participant B as Bóveda (contrato Soroban)
    participant A as Agente Blind Spot
    participant K as Constructora
    C->>B: agregar_hito(nombre, monto, vence)
    C->>B: depositar_cuota(hito, cuota) o depositar(hito)
    Note over B: La plata queda retenida
    A->>A: La cámara saca la foto y el agente la lee
    opt La cámara ve avance parcial
        A->>B: liberar_parcial(hito, monto, hash de la foto)
        B->>K: Transfiere esa parte
    end
    alt La etapa se cumplió
        A->>B: confirmar_hito(hito, hash de la foto)
        B->>K: Transfiere lo que queda
    else Venció sin evidencia
        C->>B: reclamar(hito)
        B->>C: Devuelve lo retenido
    end
```

| Función | Quién firma | Qué hace |
|---|---|---|
| `agregar_hito` | Comprador | Carga una etapa del boleto: nombre, monto y vencimiento |
| `depositar_cuota` | Comprador | Paga una cuota de la etapa; queda retenida. Cuando las cuotas completan el monto, la etapa queda fondeada |
| `depositar` | Comprador | Deposita lo que falta de la etapa (todo, si no pagó cuotas); queda retenido |
| `liberar_parcial` | Verificador (el agente) | Si la cámara ve avance parcial, libera una parte a la constructora y registra el hash de la foto. El resto sigue retenido |
| `confirmar_hito` | Verificador (el agente) | Registra el hash SHA-256 de la foto que prueba la etapa y libera lo que queda a la constructora |
| `reclamar` | Comprador | Si la etapa venció sin evidencia, recupera lo retenido (cuotas incluidas; lo liberado en parciales no vuelve) |
| `hito`, `hitos`, `partes` | Nadie (lectura) | Estado de una etapa, de todas, y quiénes participan |

La constructora no firma nada: solo recibe. Código y tests en [`soroban/contracts/boveda-hitos`](soroban/contracts/boveda-hitos).

## Qué lanzamos el domingo 20 de diciembre

La versión [v1.0.0](https://github.com/FacundoConsTech/BlindSpot/releases/tag/v1.0.0), para Ship It Argentina (BAF × Stellar):

- La app publicada en una URL abierta, con el recorrido guiado, el chat y las secciones Obra y Bóveda.
- La bóveda desplegada en testnet, con depósitos, cuotas, liberación parcial, confirmación del agente y reclamo probados con transacciones reales.
- La sección **Bóveda**: cuánto se pagó, cuánto sigue retenido, cuánto falta y cuánto volvió, leído en vivo del contrato; cada etapa con sus movimientos y transacciones, y la foto de la cámara que la liberó con un botón que recalcula su huella en el navegador y la compara con la registrada en Stellar.
- El **recorrido 360** por el interior, con sus puntos obligatorios y la fecha de cada uno (por ahora, un ejemplo dibujado).
- Un chat que también contesta sobre la plata: lee la bóveda en vivo.
- Conectar una billetera Freighter (testnet).
- Un video corto que lo muestra funcionando.

## Probalo

- **App:** https://blind-spot-three-roan.vercel.app (modo demo: obra y fotos ficticias)
- **Contrato en testnet:** [`CCDXLK56…QOAG`](https://stellar.expert/explorer/testnet/contract/CCDXLK56AVB2NBLIEO7SUVYPZOKMHOGNQMMNC4QKIXDYV2UALDVHQOAG). Una etapa se liberó en dos partes con fotos de la cámara, otra se está pagando en cuotas y una tercera, vencida sin avance, se le devolvió al comprador: [transacciones y cuentas de la demo](soroban/TESTNET.md).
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
