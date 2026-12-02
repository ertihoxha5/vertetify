<p align="center">
  <img src="frontend/public/vertetify-logo.png" alt="Vertetify" width="260">
</p>

<p align="center"><a href="README.md">English</a> &nbsp;|&nbsp; <a href="README.sq.md"><strong>Shqip</strong></a></p>

<h1 align="center">Diploma digjitale. Të verifikueshme nga kushdo.</h1>

Vertetify është një provë koncepti për lëshimin e diplomave universitare digjitale dhe verifikimin e integritetit të tyre në internet. I diplomuari ndan një lidhje ose kod QR me qasje të kufizuar; marrësi mund të verifikojë dëshminë pa marrë të dhënat e plota private të të diplomuarit.

**Ideja me një fjali:** universitetet lëshojnë → të diplomuarit zgjedhin çfarë ndajnë → kushdo mund të verifikojë.

| Sfidë | Integrimi me regjistrin | Demo |
| --- | --- | --- |
| BlockJump Kosovo Open Innovation Challenges 2026 · Sfidë 1: Certifikimet | Compellio Registry API dhe integrimi me blockchain-in lokal testues | [Hap hapësirën lokale](http://127.0.0.1:8184/?workspace) · [Shiko si funksionon](http://127.0.0.1:8184/?how) |

> **Kufijtë e demonstrimit:** projekti përdor diploma sintetike dhe institucione fiktive. Një kontroll i suksesshëm i integritetit nuk vërteton identitetin e personit, akreditimin e institucionit apo njohjen ligjore. Konfigurimi lokal parazgjedhës përdor një simulator të etiketuar; konfigurimi opsional Compellio përdor blockchain-in e tij lokal testues.

## Si funksionon

1. **Lëshimi:** një regjistrues universitar i autorizuar krijon një diplomë sintetike.
2. **Regjistrimi i provës:** Vertetify e ruan diplomën privatisht dhe regjistron një zotim kriptografik përmes regjistrit të përzgjedhur.
3. **Zgjedhja dhe ndarja:** i diplomuari shqyrton të dhënat e lejuara dhe krijon një lidhje/kod QR me afat skadimi.
4. **Verifikimi:** marrësi hap lidhjen; Vertetify kontrollon nëse ajo është aktive dhe krahason përsëri provën e diplomës para se të shfaqë fushat e lejuara.

Të dhënat personale të diplomës mbeten në bazën e të dhënave të aplikacionit. Regjistri merr të dhëna prove, jo emrin e të diplomuarit apo diplomën e plotë. Shihni [përmbledhjen e arkitekturës](docs/architecture.md) dhe [udhëzuesin e privatësisë](http://127.0.0.1:8184/?page=privacy).

## Nisja e projektit lokalisht

Ju nevojiten **Python 3.12**, **Docker Desktop me kontejnerë Linux** (ose Docker Engine) dhe **Docker Compose v2.20 ose më i ri**. Ndërtimi i parë kërkon internet për shkarkimin e imazheve dhe varësive. Konfigurimi parazgjedhës me simulator nuk kërkon çelës API të jashtëm.

1. **Merrni kodin** dhe hapni terminalin në dosjen e projektit:

   ```powershell
   git clone https://github.com/ertihoxha5/vertetify.git
   cd vertetify
   ```

2. **Krijoni konfigurimin lokal.** Kjo krijon skedarin `.env` të përjashtuar nga Git dhe një fjalëkalim të rastësishëm për bazën e të dhënave. Ruani `.env` së bashku me volumin e bazës së të dhënave.

   ```powershell
   python scripts/setup.py
   ```

3. **Ndërtoni dhe nisni** bazën e të dhënave dhe aplikacionin. Prisni derisa kontrollet e gjendjes të përfundojnë:

   ```powershell
   docker compose up -d --build --wait
   docker compose ps -a
   ```

4. **Hapni aplikacionin:** [http://127.0.0.1:8184](http://127.0.0.1:8184). Identifikimi, udhëzuesi i produktit, qasja për institucione dhe verifikuesi publik shërbehen nga i njëjti aplikacion lokal:

   - [Hapësira e përdoruesit](http://127.0.0.1:8184/?workspace)
   - [Si funksionon](http://127.0.0.1:8184/?how)
   - [Verifikuesi publik i diplomës](http://127.0.0.1:8184/verify)
   - [Kërko qasje për institucionin](http://127.0.0.1:8184/?access)

Për të provuar një llogari demonstrimi, zgjidhni rolin përkatës në faqen e identifikimit. Në një terminal tjetër, merrni fjalëkalimin lokal me komandën përkatëse, për shembull:

```powershell
docker compose exec -T web python flows.py fixture-registrar
docker compose exec -T web python flows.py fixture-holder
```

Trajtojeni rezultatin si fjalëkalim: mbajeni privat dhe mos e përfshini në fotografi ekrani. Regjistruesi mund të lëshojë një diplomë sintetike; i diplomuari mund të krijojë një lidhje ndarjeje; hapeni atë lidhje në një dritare private ose pa hyrë në llogari për ta verifikuar. [Udhëzuesi i testimit](docs/manual-testing.md) përfshin rrjedhën e plotë, ftesat, rezultatet e pritshme dhe llogaritë provuese.

Për ta ndalur aplikacionin pa fshirë të dhënat:

```powershell
docker compose down
```

Shërbimi lidhet vetëm me adresën lokale të kompjuterit. Nëse porta `8184` është e zënë, ndryshoni `WEB_PORT` në `.env` dhe rinisni Compose. Për Compellio Registry dhe blockchain-in lokal, ndiqni [udhëzuesin e konfigurimit të Compellio](docs/integrations/compellio.md); për nisjen e parë të shpejtë përdorni [simulatorin](compose.yaml).

## Verifikimi i ndërtimit

Nisni testet e izoluara nga dosja kryesore e projektit:

```powershell
python scripts/smoke.py
```

Testet ndërtojnë frontend-in me kontrolle strikte TypeScript, nisin një bazë të dhënash të izoluar, ekzekutojnë testet e backend-it dhe provojnë një rrjedhë të simuluar të lëshimit dhe verifikimit. Në fund pastrohen kontejnerët dhe volumi i përkohshëm. Për shënimet aktuale të pranimit dhe fazat e mbetura, shihni [progresin e projektit](docs/progress.md).

## Burimet e projektit

- [Përmbledhja e sfidës dhe kërkesat](docs/challenge.md)
- [Arkitektura](docs/architecture.md)
- [Udhëzuesi i testimit](docs/manual-testing.md)
- [Udhëzuesi i integrimit Compellio](docs/integrations/compellio.md)
- [Videoja demonstruese](docs/submission/demo.mp4) · [Raporti i garës](docs/submission/report.pdf)
- [Indeksi i dëshmive](docs/evidence/index.md)

Zhvilluar nga Erti Hoxha.
