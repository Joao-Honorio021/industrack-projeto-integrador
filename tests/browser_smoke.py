"""Run against a demo production build and, optionally, the local Vite/API pair."""

import argparse
import os
import json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect


def login(page, base, email, destination):
    page.goto(base + "/eventos")
    expect(page.get_by_role("heading", name="Entrar na plataforma")).to_be_visible()
    page.get_by_label("E-mail", exact=True).fill(email)
    page.locator("input[type=password]").fill("teste-ficticio")
    page.get_by_role("button", name="Entrar", exact=True).click()
    page.wait_for_url("**/" + destination)


def run(browser, base, demo):
    page = browser.new_page(viewport={"width": 1440, "height": 950})
    errors = []
    calls = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("request", lambda req: calls.append(req.url))
    login(page, base, "admin@industrack.demo", "dashboard")
    expect(page.get_by_role("heading", name="Visão geral da produção")).to_be_visible()
    for path in [
        "monitoramento",
        "maquinas",
        "eventos",
        "alertas",
        "relatorios",
        "simulador",
    ]:
        page.locator(f'nav a[href="/{path}"]').click()
        expect(page.locator("main h1")).to_be_visible()
    page.get_by_role("button", name="Executar cenário").click()
    page.get_by_role("button", name="Iniciar cenário").click()
    page.get_by_label("Velocidade").select_option("4")
    expect(page.get_by_role("button", name="Executar cenário")).to_be_enabled(
        timeout=12000
    )
    page.locator('nav a[href="/eventos"]').click()
    page.get_by_label("Máquina", exact=True).select_option("1")
    page.get_by_label("Estado", exact=True).select_option("stop")
    expect(page.get_by_role("cell", name="Interrupção do ciclo CNC")).to_be_visible()
    page.locator('nav a[href="/alertas"]').click()
    expect(page.get_by_text("Parada prolongada", exact=True).first).to_be_visible()
    page.get_by_role("button", name="Reconhecer", exact=True).first.click()
    expect(page.get_by_role("button", name="Reconhecido").first).to_be_disabled()
    page.locator('nav a[href="/maquinas"]').click()
    page.get_by_role("button", name="Cadastrar máquina").click()
    page.get_by_label("Código", exact=True).fill("TST-013")
    page.get_by_label("Nome", exact=True).fill("Posto de prova")
    page.get_by_role("button", name="Salvar máquina").click()
    page.get_by_label("Pesquisar máquina").fill("TST-013")
    expect(page.get_by_role("button", name="Posto de prova")).to_be_visible()
    page.reload()
    expect(page.get_by_role("button", name="Posto de prova")).to_be_visible()
    page.get_by_role("button", name="Editar TST-013").click()
    page.get_by_label("Nome", exact=True).fill("Posto revisado")
    page.get_by_role("button", name="Salvar máquina").click()
    page.get_by_role("button", name="Desativar TST-013").click()
    page.get_by_role("dialog").get_by_role(
        "button", name="Desativar", exact=True
    ).click()
    page.get_by_label("Estado", exact=True).select_option("inactive")
    expect(page.get_by_role("button", name="Posto revisado")).to_be_visible()
    page.locator('nav a[href="/relatorios"]').click()
    with page.expect_download() as download:
        page.get_by_role("button", name="Exportar CSV").click()
    assert "Monitorado (min)" in Path(download.value.path()).read_text(
        encoding="utf-8-sig"
    )
    page.goto(base + "/dashboard")
    page.get_by_label("Setor", exact=True).select_option("1")
    page.get_by_label("Período", exact=True).select_option("60")
    expect(page.locator(".donut strong")).to_have_text("4")
    page.set_viewport_size({"width": 390, "height": 844})
    for path in ("dashboard", "monitoramento", "simulador", "eventos", "relatorios"):
        page.goto(base + "/" + path)
        expect(page.locator("main h1")).to_be_visible()
        assert page.evaluate(
            "document.documentElement.scrollWidth<=window.innerWidth"
        ), path
    page.get_by_role("button", name="Abrir menu").click()
    expect(page.locator('nav a[href="/simulador"]')).to_be_visible()
    page.locator('nav a[href="/simulador"]').click()
    page.get_by_role("button", name="Sair").click()
    expect(page.get_by_role("heading", name="Entrar na plataforma")).to_be_visible()
    assert page.evaluate("sessionStorage.getItem('industrack.profile.v1')===null")
    if demo:
        assert page.evaluate("sessionStorage.getItem('industrack.plant.v1')===null")
        assert not any("/api/" in url for url in calls)
    assert not errors, errors
    page.close()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--demo", default="http://localhost:4173")
    parser.add_argument("--local")
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=os.getenv("CHROME_BIN") or None,
            args=json.loads(os.getenv("CHROME_ARGS", "[]")),
        )
        if args.demo:
            run(browser, args.demo, True)
        if args.local:
            run(browser, args.local, False)
        for role, destination, blocked in [
            ("gestor", "dashboard", "maquinas"),
            ("operador", "monitoramento", "relatorios"),
            ("pessoa", "dashboard", "maquinas"),
        ]:
            p = browser.new_page()
            login(p, args.demo, role + "@industrack.demo", destination)
            assert not p.locator('nav a[href="/' + blocked + '"]').count()
            p.goto(args.demo + "/" + blocked)
            p.wait_for_url("**/" + destination)
            p.close()
        browser.close()
    print("Fluxos de navegador aprovados.")


if __name__ == "__main__":
    main()
