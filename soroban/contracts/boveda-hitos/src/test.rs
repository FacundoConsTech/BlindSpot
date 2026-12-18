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

#[test]
fn las_cuotas_completan_el_hito() {
    let e = escenario();
    let saldo_inicial = e.token.balance(&e.comprador);
    let vence = e.env.ledger().timestamp() + UN_MES;
    let id = e
        .boveda
        .agregar_hito(&String::from_str(&e.env, "Mampostería"), &MONTO, &vence);

    e.boveda.depositar_cuota(&id, &(MONTO / 4));
    e.boveda.depositar_cuota(&id, &(MONTO / 4));
    let hito = e.boveda.hito(&id);
    assert_eq!(hito.depositado, MONTO / 2);
    assert_eq!(hito.estado, Estado::Pendiente);

    e.boveda.depositar_cuota(&id, &(MONTO / 2));
    assert_eq!(e.boveda.hito(&id).estado, Estado::Fondeado);
    assert_eq!(e.token.balance(&e.boveda.address), MONTO);
    assert_eq!(e.token.balance(&e.comprador), saldo_inicial - MONTO);
}

#[test]
fn una_cuota_no_puede_pasarse_del_monto() {
    let e = escenario();
    let vence = e.env.ledger().timestamp() + UN_MES;
    let id = e
        .boveda
        .agregar_hito(&String::from_str(&e.env, "Mampostería"), &MONTO, &vence);
    e.boveda.depositar_cuota(&id, &(MONTO / 2));

    assert_eq!(e.boveda.try_depositar_cuota(&id, &MONTO), Err(Ok(error(Error::MontoInvalido))));
    assert_eq!(e.boveda.try_depositar_cuota(&id, &0), Err(Ok(error(Error::MontoInvalido))));
}

#[test]
fn depositar_completa_lo_que_falta_despues_de_las_cuotas() {
    let e = escenario();
    let saldo_inicial = e.token.balance(&e.comprador);
    let vence = e.env.ledger().timestamp() + UN_MES;
    let id = e
        .boveda
        .agregar_hito(&String::from_str(&e.env, "Mampostería"), &MONTO, &vence);
    e.boveda.depositar_cuota(&id, &(MONTO / 4));
    e.boveda.depositar(&id);

    assert_eq!(e.token.balance(&e.boveda.address), MONTO);
    assert_eq!(e.token.balance(&e.comprador), saldo_inicial - MONTO);
    assert_eq!(e.boveda.hito(&id).estado, Estado::Fondeado);
}

#[test]
fn la_liberacion_parcial_paga_una_parte_y_confirmar_el_resto() {
    let e = escenario();
    let vence = e.env.ledger().timestamp() + UN_MES;
    let id = e
        .boveda
        .agregar_hito(&String::from_str(&e.env, "Estructura hasta piso 2"), &MONTO, &vence);
    e.boveda.depositar(&id);

    let parte = MONTO * 4 / 10;
    e.boveda.liberar_parcial(&id, &parte, &foto(&e.env));
    assert_eq!(e.token.balance(&e.constructora), parte);
    assert_eq!(e.token.balance(&e.boveda.address), MONTO - parte);
    let hito = e.boveda.hito(&id);
    assert_eq!(hito.liberado, parte);
    assert_eq!(hito.estado, Estado::Fondeado);

    e.boveda.confirmar_hito(&id, &foto(&e.env));
    assert_eq!(e.token.balance(&e.constructora), MONTO);
    assert_eq!(e.token.balance(&e.boveda.address), 0);
    assert_eq!(e.boveda.hito(&id).estado, Estado::Liberado);
}

#[test]
fn la_liberacion_parcial_no_puede_liberar_todo_ni_sin_plata() {
    let e = escenario();
    let vence = e.env.ledger().timestamp() + UN_MES;
    let id = e
        .boveda
        .agregar_hito(&String::from_str(&e.env, "Estructura"), &MONTO, &vence);

    let sin_plata = e.boveda.try_liberar_parcial(&id, &(MONTO / 2), &foto(&e.env));
    assert_eq!(sin_plata, Err(Ok(error(Error::EstadoInvalido))));

    e.boveda.depositar(&id);
    let todo = e.boveda.try_liberar_parcial(&id, &MONTO, &foto(&e.env));
    assert_eq!(todo, Err(Ok(error(Error::MontoInvalido))));
}

#[test]
fn reclamar_devuelve_solo_lo_retenido_despues_de_una_parcial() {
    let e = escenario();
    let saldo_inicial = e.token.balance(&e.comprador);
    let vence = e.env.ledger().timestamp() + UN_MES;
    let id = e
        .boveda
        .agregar_hito(&String::from_str(&e.env, "Instalaciones"), &MONTO, &vence);
    e.boveda.depositar(&id);
    let parte = MONTO * 3 / 10;
    e.boveda.liberar_parcial(&id, &parte, &foto(&e.env));

    e.env.ledger().with_mut(|l| l.timestamp = vence + 1);
    e.boveda.reclamar(&id);

    assert_eq!(e.token.balance(&e.constructora), parte);
    assert_eq!(e.token.balance(&e.comprador), saldo_inicial - parte);
    assert_eq!(e.token.balance(&e.boveda.address), 0);
    assert_eq!(e.boveda.hito(&id).estado, Estado::Devuelto);
}

#[test]
fn reclamar_devuelve_las_cuotas_de_un_hito_incompleto() {
    let e = escenario();
    let saldo_inicial = e.token.balance(&e.comprador);
    let vence = e.env.ledger().timestamp() + UN_MES;
    let id = e
        .boveda
        .agregar_hito(&String::from_str(&e.env, "Terminaciones"), &MONTO, &vence);
    e.boveda.depositar_cuota(&id, &(MONTO / 4));

    e.env.ledger().with_mut(|l| l.timestamp = vence + 1);
    e.boveda.reclamar(&id);

    assert_eq!(e.token.balance(&e.comprador), saldo_inicial);
    assert_eq!(e.boveda.hito(&id).estado, Estado::Devuelto);
}

fn error(e: Error) -> soroban_sdk::Error {
    e.into()
}
