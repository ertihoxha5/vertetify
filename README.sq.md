<p align="center">
  <img src="frontend/public/vertetify-logo.png" alt="Vertetify" width="270">
</p>

<p align="center"><a href="README.md">ENGLISH</a> &nbsp;·&nbsp; <a href="README.sq.md"><strong>SHQIP</strong></a></p>

<h1 align="center">Kredenciale që mund t'i provosh.<br>Të dhëna që i kontrollon vetë.</h1>

<p align="center">
  Vertetify eksploron si mund ta vërtetojë i diplomuari kredencialin universitar pa ndarë diplomën e plotë.<br>
  Universiteti regjistron provën kriptografike; i diplomuari jep qasje të përkohshme; marrësi e kontrollon atë.
</p>

<p align="center">
  <a href="http://127.0.0.1:8184/?how"><strong>Eksploro idenë</strong></a>
  &nbsp;·&nbsp;
  <a href="http://127.0.0.1:8184/?workspace"><strong>Hap hapësirën e punës</strong></a>
  &nbsp;·&nbsp;
  <a href="http://127.0.0.1:8184/verify"><strong>Provo verifikuesin</strong></a>
</p>

<p align="center"><a href="#nisja-lokale"><strong>Hera e parë këtu? Kalo te nisja lokale ↓</strong></a></p>

<p align="center"><sub>BlockJump Kosovo Open Innovation Challenges 2026 · Sfidë 1: Certifikimet · Integrimi me Compellio Registry</sub></p>

<p align="center">
  <img src="docs/evidence/web-demo/home-1440.png" alt="Faqja e Vertetify me pamje të një diplome sintetike" width="100%">
</p>

> **Prototip, jo shërbim prodhimi për kredenciale.** Vertetify përdor diploma sintetike dhe institucione fiktive. Një kontroll i suksesshëm i integritetit nuk vërteton identitetin e paraqitësit, akreditimin e institucionit apo njohjen ligjore. Konfigurimi lokal parazgjedhës përdor një simulator të etiketuar qartë; konfigurimi opsional Compellio përdor blockchain-in e tij lokal testues.

## Në këtë faqe

**[Nisja lokale ↓](#nisja-lokale)** · [Ideja](#ideja) · [Rrjedha e diplomës](#rrjedha-e-diplomës) · [Dizajni i sistemit](#dizajni-i-sistemit) · [Privatësia dhe kufijtë e besimit](#privatësia-dhe-kufijtë-e-besimit) · [Provo rrjedhën](#provo-rrjedhën) · [Testimi](#testimi-i-projektit) · [Struktura e projektit](#struktura-e-projektit)

## Ideja

Verifikimi i diplomave shpesh kërkon një kërkesë manuale drejtuar institucionit lëshues. Vertetify eksploron një përvojë tjetër: institucioni regjistron provën e kredencialit, i diplomuari kontrollon ndarjen e përkohshme dhe marrësi mund ta kontrollojë provën në internet.

| Roli | Çfarë bën |
| --- | --- |
| **Regjistruesi universitar** | Krijon dhe konfirmon një diplomë sintetike për institucionin. |
| **I diplomuari** | Shqyrton diplomën, zgjedh çfarë ndan dhe krijon një lidhje ose kod QR që mund të çaktivizohet. |
| **Marrësi** | Hap lidhjen pa llogari dhe kontrollon provën aktuale. |
| **Operatori i platformës** | Shqyrton kërkesat për qasje institucionale dhe mbështet demonstrimin lokal. |

### Rrjedha e diplomës

```mermaid
flowchart LR
    R[Regjistruesi universitar] -->|lëshon diplomë sintetike| V[Vertetify]
    V -->|regjistron provën kriptografike| C[Regjistri i zgjedhur]
    G[I diplomuari] -->|shqyrton dhe zgjedh të ndajë| V
    V -->|krijon ndarje me afat| L[Lidhje e kufizuar ose QR]
    L -->|hapet nga marrësi| P[Verifikuesi publik]
    P -->|kontrollon ndarjen dhe provën| C
    C -->|kthen provën e regjistrit| P
    P -->|përputhje: vetëm fushat e lejuara| E[Marrësi]
    P -.->|e padisponueshme ose mospërputhje: pa të dhëna diplome| E
```

1. **Lëshimi:** regjistruesi i autorizuar krijon dhe konfirmon diplomë sintetike.
2. **Regjistrimi:** dispatcher-i dërgon zotimin kriptografik te regjistri i konfiguruar dhe ruan rezultatin.
3. **Ndarja:** i diplomuari shqyrton fushat e lejuara dhe krijon lidhje/kod QR shtatëditor. Mund ta çaktivizojë më herët.
4. **Verifikimi:** marrësi hap ndarjen. Vertetify kontrollon nëse është ende aktive dhe e rikontrollon provën para se të zbulojë katër fushat akademike të lejuara.

## Dizajni i sistemit

Ndërfaqja React dhe TypeScript dhe API-ja FastAPI përdorin të njëjtin origjinë. PostgreSQL ruan të dhënat private të aplikacionit dhe gjendjen e qëndrueshme të punëve. Dispatcher-i trajton shkrimet në regjistër; verifikimi i lexon provat përsëri kur përdoret ndarja.

```mermaid
flowchart TB
    subgraph People["Përdoruesit"]
        Registrar[Regjistruesi universitar]
        Graduate[I diplomuari]
        Recipient[Marrësi]
    end

    subgraph Vertetify["Vertetify · aplikacion me të njëjtin origjinë"]
        UI[React + TypeScript]
        API[FastAPI]
        DB[(PostgreSQL<br/>kredenciale · ndarje · radhë · auditim)]
        Dispatcher[Dispatcher-i i lëshimit]
        Adapter{Përshtatësi i regjistrit}
        UI <--> API
        API <--> DB
        Dispatcher <--> DB
        Dispatcher --> Adapter
    end

    Registrar --> UI
    Graduate --> UI
    Recipient -->|lidhje ndarjeje / QR| UI

    Adapter -->|parazgjedhje| Simulator[(Simulator lokal i etiketuar)]
    Adapter -->|opsional| Compellio[Compellio Registry API]
    Compellio --> Chain[(Blockchain lokal testues)]
    API -->|lexon prova të reja| Adapter
    API -->|ndarje aktive + provë e përputhur| Recipient
```

### Çfarë kontrollohet

Zotimi i diplomës dhe regjistrimi përmbushin qëllime të ndryshme: i pari lidh fushat private akademike me një nonce të rastësishëm; i dyti i mundëson Vertetify-it ta kontrollojë ngarkesën e regjistruar kundrejt provës së regjistrit. Në modalitetin Compellio, verifikuesi kontrollon të dhënat përkatëse të TAR-it dhe checksum-in e kontratës lokale. Nëse ndarja është joaktive, prova nuk përputhet ose ofruesi nuk është i disponueshëm, verifikuesi nuk shfaq të dhënat e diplomës.

```mermaid
sequenceDiagram
    actor Registrar as Regjistruesi
    participant App as Vertetify
    participant DB as PostgreSQL
    participant Worker as Dispatcher
    participant Registry as Regjistri i zgjedhur
    actor Graduate as I diplomuari
    actor Recipient as Marrësi

    Registrar->>App: Krijon draftin dhe konfirmon lëshimin
    App->>DB: Ruaj kredencialin dhe radhën e regjistrimit
    Worker->>DB: Merr punën nga radha
    Worker->>Registry: Regjistron zotimin
    Registry-->>Worker: Kthen referencën e regjistrit
    Worker->>DB: Ruaj referencën dhe gjendjen e verifikimit
    Graduate->>App: Krijon ndarje të kufizuar
    App->>DB: Ruaj ndarje me afat dhe çaktivizim
    Recipient->>App: Hap lidhjen e ndarjes
    App->>DB: Kontrollon nëse ndarja është aktive
    App->>Registry: Lexon përsëri provën
    Registry-->>App: Kthen provën aktuale
    alt Ndarja aktive dhe prova përputhet
        App-->>Recipient: Shfaq katër fushat e lejuara
    else Ka skaduar, është çaktivizuar, nuk përputhet ose mungon
        App-->>Recipient: Nuk shfaq të dhënat e diplomës
    end
```

## Privatësia dhe kufijtë e besimit

| Të dhënat ose kontrolli | Sjellja e prototipit |
| --- | --- |
| Të dhënat e diplomës | Ruhen në bazën e të dhënave të aplikacionit; diploma e plotë nuk publikohet në regjistër. |
| Ngarkesa e regjistrit | Përmban prova kriptografike dhe metadata të regjistrit, jo emrin e të diplomuarit apo diplomën e plotë. |
| Pamja publike | Në rast përputhjeje të vlefshme, ndan identifikuesin e institucionit, çmimin akademik, programin dhe datën e diplomimit. |
| Qasja përmes ndarjes | Lidhja skadon pas shtatë ditësh dhe mund të çaktivizohet më herët nga i diplomuari. |
| Dështimi i verifikimit | Ndarja joaktive, mospërputhja apo prova e padisponueshme nuk zbulojnë të dhëna të diplomës. |
| Vendosja lokale | Aplikacioni lidhet vetëm lokalisht; llogaritë dhe institucionet demonstrative janë sintetike. |
| Identiteti dhe akreditimi | Nuk vërtetohen nga përputhja e integritetit; kërkojnë procese të veçanta të besuara. |

## Nisja lokale

### Parakushtet

- Python **3.12**
- Docker Desktop me kontejnerë Linux ose Docker Engine
- Docker Compose **v2.20 ose më i ri**
- Qasje në internet për ndërtimin e parë të imazheve

Simulatori parazgjedhës nuk kërkon çelës API të jashtëm. Komandat më poshtë ekzekutohen nga terminali në dosjen e projektit.

### 1 · Merr kodin

```powershell
git clone https://github.com/ertihoxha5/vertetify.git
cd vertetify
```

### 2 · Krijo konfigurimin privat lokal

Kjo krijon një skedar `.env` të përjashtuar nga Git dhe një fjalëkalim të rastësishëm për bazën lokale të të dhënave. Ruajeni `.env` bashkë me volumin e bazës së të dhënave; mos e publikoni dhe mos e ndani skedarin.

```powershell
python scripts/setup.py
```

### 3 · Ndërto dhe nis aplikacionin

```powershell
docker compose up -d --build --wait
docker compose ps -a
```

Baza e të dhënave dhe aplikacioni web duhet të raportojnë gjendje të shëndetshme. Worker-i njëherësh i konfigurimit duhet të përfundojë me sukses, ndërsa dispatcher-i duhet të vazhdojë punën.

### 4 · Hap Vertetify

- [Përmbledhja e produktit](http://127.0.0.1:8184/)
- [Identifikimi në hapësirën e punës](http://127.0.0.1:8184/?workspace)
- [Udhëzuesi hap pas hapi](http://127.0.0.1:8184/?how)
- [Verifikuesi publik](http://127.0.0.1:8184/verify)
- [Qasja institucionale](http://127.0.0.1:8184/?access)

Nëse porta `8184` është e zënë, caktoni `WEB_PORT` në `.env` dhe rinisni Compose. Baza lokale e të dhënave ruhet në një volum privat Docker.

### Ndalimi pa fshirë të dhënat lokale

```powershell
docker compose down
```

`docker compose down` ndal dhe heq kontejnerët e aplikacionit, por ruan volumin e bazës së të dhënave. Mos shtoni `-v` përveç rastit kur dëshironi ta fshini atë të dhënë lokale.

### Opsionale · Përdor blockchain-in lokal testues Compellio

Nisja parazgjedhëse përdor simulatorin. Për të nisur Compellio Registry dhe blockchain-in e tij lokal, ndiqni [udhëzuesin e konfigurimit Compellio](docs/integrations/compellio.md). Ky është ambient testimi lokal, jo blockchain publik apo prodhimi.

## Provo rrjedhën

1. Hapni [identifikimin e hapësirës së punës](http://127.0.0.1:8184/?workspace) dhe zgjidhni **Registrar · Juniper Valley**.
2. Në një terminal tjetër, merrni fjalëkalimin lokal të llogarisë testuese:

   ```powershell
   docker compose exec -T web python flows.py fixture-registrar
   ```

3. Hyni, hapni **Issue a diploma**, krijoni draftin dhe konfirmoni lëshimin. Prisni derisa gjendja të bëhet **issued**.
4. Dilni dhe zgjidhni **Graduate · Juniper Valley**. Merrni fjalëkalimin lokal të të diplomuarit:

   ```powershell
   docker compose exec -T web python flows.py fixture-holder
   ```

5. Hyni, hapni diplomën dhe krijoni ndarjen. Hapni lidhjen në një dritare private të shfletuesit për ta verifikuar pa sesion.
6. Çaktivizoni ndarjen në portofolin e të diplomuarit dhe rihapni të njëjtën lidhje. Verifikuesi nuk duhet të shfaqë të dhënat e diplomës.

Fjalëkalimet testuese janë të ndjeshme edhe në demonstrim lokal. Mos i përfshini rezultatet e komandave, ftesat, lidhjet e ndarjes apo kodet QR në fotografi ekrani ose regjistra publikë. Për ftesat, rolet e tjera dhe rezultatet e pritshme, shihni [udhëzuesin manual të testimit](docs/manual-testing.md).

## Testimi i projektit

Nisni testet e izoluara nga dosja kryesore e projektit:

```powershell
python scripts/smoke.py
```

Skripti ndërton frontend-in me kontrolle strikte TypeScript, nis një projekt të izoluar Compose dhe bazë të veçantë të dhënash, ekzekuton testet e backend-it dhe provon një rrjedhë të simuluar regjistrimi e kërkimi. Në fund pastron kontejnerët dhe volumin e përkohshëm. [Regjistri i pranimit](docs/progress.md) dokumenton çfarë është dhe çfarë nuk është verifikuar.

## Struktura e projektit

| Rruga | Qëllimi |
| --- | --- |
| `frontend/src/` | Ndërfaqet React dhe TypeScript për produktin, regjistruesin, të diplomuarin dhe verifikuesin |
| `backend/main.py` | Rrugët FastAPI dhe shërbimi i aplikacionit me të njëjtin origjinë |
| `backend/issuance.py`, `dispatch.py` | Lëshimi i kredencialit dhe puna e qëndrueshme e regjistrimit |
| `backend/proof.py`, `registry.py` | Krijimi i provës, simuluesi dhe përshtatësi Compellio |
| `backend/store.py`, `backend/migrations/` | Qasja në PostgreSQL dhe skema me versione |
| `compose.yaml`, `compose.registry.yaml` | Simulatori lokal dhe vendosja opsionale Compellio |
| `scripts/smoke.py` | Ndërtimi i izoluar, kontrollet e backend-it dhe rrjedha e simuluar |

## Mëso më shumë

- [Fusha e sfidës dhe kërkesat](docs/challenge.md)
- [Arkitektura dhe vendimet e zbatimit](docs/architecture.md)
- [Udhëzuesi manual i testimit](docs/manual-testing.md)
- [Udhëzuesi për Compellio Registry lokal](docs/integrations/compellio.md)
- [Hipoteza e adoptimit](docs/adoption.md)
- [Indeksi i dëshmive](docs/evidence/index.md)
- [Progresi i projektit dhe kushtet e publikimit](docs/progress.md)

---

<p align="center"><strong>Zhvilluar nga Erti Hoxha</strong><br><sub>BlockJump Kosovo Open Innovation Challenges 2026 · Sfidë 1: Certifikimet</sub></p>
