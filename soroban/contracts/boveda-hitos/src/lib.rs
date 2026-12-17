#![no_std]
//! Bóveda de hitos de Blind Spot.
//!
//! El comprador en pozo deposita el pago de cada hito del boleto en este contrato.
//! La plata solo se libera a la constructora cuando el verificador (el agente de
//! Blind Spot, que mira la cámara de obra) confirma el hito y deja registrado el
//! hash de la foto que lo prueba. Si el hito vence sin evidencia, el comprador
//! recupera lo depositado. La constructora no firma nada: solo recibe.

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, panic_with_error, token, Address, BytesN, Env,
    String, Vec,
};

/// Unas 30 días de ledgers (5 s cada uno): cuánto se extiende la vida de los datos al tocarlos.
const VIDA_EXTENDIDA: u32 = 518_400;
const UMBRAL_VIDA: u32 = 120_960;

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum Estado {
    /// Cargado desde el boleto, todavía sin plata.
    Pendiente,
    /// El comprador depositó; la plata está retenida en el contrato.
    Fondeado,
    /// El verificador confirmó con evidencia y la plata pasó a la constructora.
    Liberado,
    /// Venció sin evidencia y la plata volvió al comprador.
    Devuelto,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Hito {
    pub nombre: String,
    /// En la unidad mínima del token (stroops para XLM: 1 XLM = 10.000.000).
    pub monto: i128,
    /// Fecha límite del boleto, en segundos Unix.
    pub vence: u64,
    pub estado: Estado,
    /// Hash SHA-256 de la foto de la cámara que confirmó el hito.
    pub evidencia: Option<BytesN<32>>,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Partes {
    pub comprador: Address,
    pub constructora: Address,
    pub verificador: Address,
    pub token: Address,
}

#[contracttype]
#[derive(Clone)]
enum Clave {
    Partes,
    CantidadHitos,
    Hito(u32),
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    HitoInexistente = 1,
    EstadoInvalido = 2,
    TodaviaNoVence = 3,
    MontoInvalido = 4,
    FechaInvalida = 5,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct HitoCargado {
    #[topic]
    pub id: u32,
    pub monto: i128,
    pub vence: u64,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct HitoFondeado {
    #[topic]
    pub id: u32,
    pub monto: i128,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct HitoLiberado {
    #[topic]
    pub id: u32,
    pub monto: i128,
    pub evidencia: BytesN<32>,
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct HitoDevuelto {
    #[topic]
    pub id: u32,
    pub monto: i128,
}

#[contract]
pub struct BovedaHitos;

#[contractimpl]
impl BovedaHitos {
    /// Se llama una sola vez, al desplegar: fija quién compra, quién construye,
    /// quién verifica y con qué token se paga.
    pub fn __constructor(env: Env, comprador: Address, constructora: Address, verificador: Address, token: Address) {
        env.storage().instance().set(
            &Clave::Partes,
            &Partes {
                comprador,
                constructora,
                verificador,
                token,
            },
        );
        env.storage().instance().set(&Clave::CantidadHitos, &0u32);
    }

    /// El comprador carga un hito del boleto. Devuelve su número.
    pub fn agregar_hito(env: Env, nombre: String, monto: i128, vence: u64) -> u32 {
        let partes = partes(&env);
        partes.comprador.require_auth();
        if monto <= 0 {
            panic_with_error!(&env, Error::MontoInvalido);
        }
        if vence <= env.ledger().timestamp() {
            panic_with_error!(&env, Error::FechaInvalida);
        }
        let id: u32 = env.storage().instance().get(&Clave::CantidadHitos).unwrap_or(0);
        guardar_hito(
            &env,
            id,
            &Hito {
                nombre,
                monto,
                vence,
                estado: Estado::Pendiente,
                evidencia: None,
            },
        );
        env.storage().instance().set(&Clave::CantidadHitos, &(id + 1));
        extender_instancia(&env);
        HitoCargado { id, monto, vence }.publish(&env);
        id
    }

    /// El comprador deposita el monto del hito. Queda retenido en el contrato.
    pub fn depositar(env: Env, id: u32) {
        let partes = partes(&env);
        partes.comprador.require_auth();
        let mut hito = leer_hito(&env, id);
        if hito.estado != Estado::Pendiente {
            panic_with_error!(&env, Error::EstadoInvalido);
        }
        token::TokenClient::new(&env, &partes.token).transfer(
            &partes.comprador,
            env.current_contract_address(),
            &hito.monto,
        );
        hito.estado = Estado::Fondeado;
        guardar_hito(&env, id, &hito);
        HitoFondeado { id, monto: hito.monto }.publish(&env);
    }

    /// Solo el verificador (el agente de Blind Spot) puede confirmar un hito, y
    /// tiene que dejar el hash de la foto de la cámara que lo prueba. Al confirmar,
    /// la plata pasa a la constructora.
    pub fn confirmar_hito(env: Env, id: u32, evidencia: BytesN<32>) {
        let partes = partes(&env);
        partes.verificador.require_auth();
        let mut hito = leer_hito(&env, id);
        if hito.estado != Estado::Fondeado {
            panic_with_error!(&env, Error::EstadoInvalido);
        }
        token::TokenClient::new(&env, &partes.token).transfer(
            &env.current_contract_address(),
            &partes.constructora,
            &hito.monto,
        );
        hito.estado = Estado::Liberado;
        hito.evidencia = Some(evidencia.clone());
        guardar_hito(&env, id, &hito);
        HitoLiberado {
            id,
            monto: hito.monto,
            evidencia,
        }
        .publish(&env);
    }

    /// Si el hito venció y la cámara nunca lo confirmó, el comprador recupera la plata.
    pub fn reclamar(env: Env, id: u32) {
        let partes = partes(&env);
        partes.comprador.require_auth();
        let mut hito = leer_hito(&env, id);
        if hito.estado != Estado::Fondeado {
            panic_with_error!(&env, Error::EstadoInvalido);
        }
        if env.ledger().timestamp() <= hito.vence {
            panic_with_error!(&env, Error::TodaviaNoVence);
        }
        token::TokenClient::new(&env, &partes.token).transfer(
            &env.current_contract_address(),
            &partes.comprador,
            &hito.monto,
        );
        hito.estado = Estado::Devuelto;
        guardar_hito(&env, id, &hito);
        HitoDevuelto { id, monto: hito.monto }.publish(&env);
    }

    pub fn hito(env: Env, id: u32) -> Hito {
        leer_hito(&env, id)
    }

    pub fn hitos(env: Env) -> Vec<Hito> {
        let cantidad: u32 = env.storage().instance().get(&Clave::CantidadHitos).unwrap_or(0);
        let mut lista = Vec::new(&env);
        for id in 0..cantidad {
            lista.push_back(leer_hito(&env, id));
        }
        lista
    }

    pub fn partes(env: Env) -> Partes {
        partes(&env)
    }
}

fn partes(env: &Env) -> Partes {
    env.storage().instance().get(&Clave::Partes).unwrap()
}

fn leer_hito(env: &Env, id: u32) -> Hito {
    env.storage()
        .persistent()
        .get(&Clave::Hito(id))
        .unwrap_or_else(|| panic_with_error!(env, Error::HitoInexistente))
}

fn guardar_hito(env: &Env, id: u32, hito: &Hito) {
    let clave = Clave::Hito(id);
    env.storage().persistent().set(&clave, hito);
    env.storage().persistent().extend_ttl(&clave, UMBRAL_VIDA, VIDA_EXTENDIDA);
}

fn extender_instancia(env: &Env) {
    env.storage().instance().extend_ttl(UMBRAL_VIDA, VIDA_EXTENDIDA);
}

mod test;
