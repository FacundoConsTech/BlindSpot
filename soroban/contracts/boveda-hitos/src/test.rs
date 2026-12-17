#![cfg(test)]

use super::*;
use soroban_sdk::{
    testutils::{Address as _, Ledger},
    token::{StellarAssetClient, TokenClient},
    Address, BytesN, Env, String,
};

struct Escenario<'a> {
    env: Env,
    comprador: Address,
    constructora: Address,
    token: TokenClient<'a>,
    boveda: BovedaHitosClient<'a>,
}

const UN_MES: u64 = 30 * 24 * 60 * 60;
const MONTO: i128 = 1_000_0000000; // 1.000 unidades del token

fn escenario<'a>() -> Escenario<'a> {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().with_mut(|l| l.timestamp = 1_766_000_000);

    let comprador = Address::generate(&env);
    let constructora = Address::generate(&env);
    let verificador = Address::generate(&env);
    let emisor = Address::generate(&env);

    let activo = env.register_stellar_asset_contract_v2(emisor);
    StellarAssetClient::new(&env, &activo.address()).mint(&comprador, &(MONTO * 10));
    let token = TokenClient::new(&env, &activo.address());

    let id = env.register(
        BovedaHitos,
        (&comprador, &constructora, &verificador, &activo.address()),
    );
    let boveda = BovedaHitosClient::new(&env, &id);
    Escenario {
        env,
        comprador,
        constructora,
        token,
        boveda,
    }
}

fn foto(env: &Env) -> BytesN<32> {
    BytesN::from_array(env, &[7; 32])
}

#[test]
fn el_hito_confirmado_libera_la_plata_a_la_constructora() {
    let e = escenario();
    let vence = e.env.ledger().timestamp() + UN_MES;
    let id = e
        .boveda
        .agregar_hito(&String::from_str(&e.env, "Estructura hasta piso 2"), &MONTO, &vence);

    e.boveda.depositar(&id);
    assert_eq!(e.token.balance(&e.boveda.address), MONTO);
    assert_eq!(e.boveda.hito(&id).estado, Estado::Fondeado);

    e.boveda.confirmar_hito(&id, &foto(&e.env));
    assert_eq!(e.token.balance(&e.constructora), MONTO);
    assert_eq!(e.token.balance(&e.boveda.address), 0);
    let hito = e.boveda.hito(&id);
    assert_eq!(hito.estado, Estado::Liberado);
    assert_eq!(hito.evidencia, Some(foto(&e.env)));
}

#[test]
fn el_hito_vencido_sin_evidencia_vuelve_al_comprador() {
    let e = escenario();
    let saldo_inicial = e.token.balance(&e.comprador);
    let vence = e.env.ledger().timestamp() + UN_MES;
    let id = e
        .boveda
        .agregar_hito(&String::from_str(&e.env, "Mampostería"), &MONTO, &vence);
    e.boveda.depositar(&id);

    e.env.ledger().with_mut(|l| l.timestamp = vence + 1);
    e.boveda.reclamar(&id);

    assert_eq!(e.token.balance(&e.comprador), saldo_inicial);
    assert_eq!(e.token.balance(&e.constructora), 0);
    assert_eq!(e.boveda.hito(&id).estado, Estado::Devuelto);
}

#[test]
fn no_se_puede_reclamar_antes_del_vencimiento() {
    let e = escenario();
    let vence = e.env.ledger().timestamp() + UN_MES;
    let id = e
        .boveda
        .agregar_hito(&String::from_str(&e.env, "Instalaciones"), &MONTO, &vence);
    e.boveda.depositar(&id);

    let resultado = e.boveda.try_reclamar(&id);
    assert_eq!(resultado, Err(Ok(error(Error::TodaviaNoVence))));
}

#[test]
fn no_se_puede_confirmar_un_hito_sin_plata() {
    let e = escenario();
    let vence = e.env.ledger().timestamp() + UN_MES;
    let id = e
        .boveda
        .agregar_hito(&String::from_str(&e.env, "Terminaciones"), &MONTO, &vence);

    let resultado = e.boveda.try_confirmar_hito(&id, &foto(&e.env));
    assert_eq!(resultado, Err(Ok(error(Error::EstadoInvalido))));
}

#[test]
fn solo_el_verificador_puede_confirmar() {
    let e = escenario();
    let vence = e.env.ledger().timestamp() + UN_MES;
    let id = e
        .boveda
        .agregar_hito(&String::from_str(&e.env, "Estructura"), &MONTO, &vence);
    e.boveda.depositar(&id);
    e.boveda.confirmar_hito(&id, &foto(&e.env));
    // Las firmas de la última llamada: tiene que haber firmado solo el verificador.
    let firmas = e.env.auths();

    let partes = e.boveda.partes();
    assert_eq!(firmas.len(), 1);
    assert_eq!(firmas.get(0).unwrap().0, partes.verificador);
    assert_ne!(firmas.get(0).unwrap().0, e.constructora);
}

#[test]
fn rechaza_montos_y_fechas_invalidas() {
    let e = escenario();
    let ahora = e.env.ledger().timestamp();
    let nombre = String::from_str(&e.env, "Hito");
    assert_eq!(
        e.boveda.try_agregar_hito(&nombre, &0, &(ahora + UN_MES)),
        Err(Ok(error(Error::MontoInvalido)))
    );
    assert_eq!(
        e.boveda.try_agregar_hito(&nombre, &MONTO, &ahora),
        Err(Ok(error(Error::FechaInvalida)))
    );
}

#[test]
fn lista_todos_los_hitos() {
    let e = escenario();
    let vence = e.env.ledger().timestamp() + UN_MES;
    e.boveda
        .agregar_hito(&String::from_str(&e.env, "Fundaciones"), &MONTO, &vence);
    e.boveda
        .agregar_hito(&String::from_str(&e.env, "Estructura"), &MONTO, &(vence + UN_MES));
    assert_eq!(e.boveda.hitos().len(), 2);
}

fn error(e: Error) -> soroban_sdk::Error {
    e.into()
}
