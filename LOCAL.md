# Correrlo en tu compu

Necesitás Node 20 o más y npm. La API key de Anthropic es opcional: sin ella la app corre en **modo demo**.

## 1. Instalar

```bash
npm install
```

## 2. API key (opcional)

Copiá `.env.example` a `.env.local` y poné la key en `ANTHROPIC_API_KEY`. Dejá vacíos `DATABASE_URL` y `BLOB_READ_WRITE_TOKEN`: en tu compu no hacen falta. No subas `.env.local` al repo.

Sin key, o con `MOCK_AI=1`, el chat responde en modo demo: respuestas armadas a partir de los datos del proyecto, citando la foto que las prueba.

## 3. Levantar

```bash
npm run dev
```

- Chat (inicio): http://localhost:3000
- Obra (cámara y cronograma): http://localhost:3000/obra
- Filtro (antes de invertir): http://localhost:3000/filtro

## Qué tenés que ver

Las observaciones de `data/observaciones.json` y las fotos de `public/obra` (generadas con IA, obra ficticia):

- En **Obra**, el avance contra el cronograma del boleto, los hitos vencidos y la última foto de la cámara.
- En el **chat**, preguntá "¿cómo viene mi obra?". La respuesta cita la fecha de la foto.

Nadie sube fotos a mano. La evidencia viene solo de la cámara de obra.

## Opcional: rearmar las observaciones desde fotos

Poné de 8 a 12 archivos con nombre `AAAA-MM-DD.jpg` en `public/obra` y corré (necesita la key):

```bash
npm run analizar
```

Revisá `data/observaciones.json`: es lo que muestra la demo.

## Contrato (bóveda de hitos)

Necesitás Rust con el target `wasm32v1-none` y [Stellar CLI](https://developers.stellar.org/docs/tools/cli).

```bash
cd soroban
cargo test
stellar contract build
```

## Chequeos

```bash
npm run lint
npm test
npm run build
```
