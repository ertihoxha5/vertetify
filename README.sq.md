<p align="center"><img src="frontend/public/vertetify-logo.png" alt="Vertetify" width="290"></p>

<p align="center">
  <a href="./README.md"><img src="docs/assets/lang-en.svg" alt="English" width="64" height="30"></a>
  <a href="./README.sq.md"><img src="docs/assets/lang-sq.svg" alt="Shqip" width="54" height="30"></a>
</p>

# Një diplomë universitare që punëdhënësi mund ta verifikojë

Vertetify është zhvilluar për **BlockJump Kosovo 2026 · Sfida 1 (Certifications)**. Universiteti lëshon një diplomë digjitale, i diplomuari zgjedh me kë ta ndajë dhe punëdhënësi mund ta verifikojë pa hapur llogari dhe pa kontaktuar sekretarinë.

I diplomuari dërgon një lidhje ose kod QR. Lidhja skadon pas shtatë ditësh dhe mund të çaktivizohet më herët. Kur provat përputhen, marrësi sheh identifikuesin e institucionit lëshues, titullin e fituar, programin dhe datën e diplomimit. Emri dhe diploma e plotë mbeten në hapësirat private të universitetit dhe të të diplomuarit. Demonstrimi përdor institucione fiktive dhe të dhëna sintetike.

**Për jurinë** · [Shikoni demonstrimin](docs/submission/demo.mp4) · [Lexoni raportin](docs/submission/report.pdf) · [Shihni provat e një verifikimi në Regjistër](docs/evidence/compellio-local.md)

## Si ta nisni demonstrimin në Windows

Ju duhen Git, Python 3.12, PowerShell dhe Docker Desktop me kontejnerë Linux dhe Compose v2.20 ose më të ri. Për ndërtimin e parë duhet lidhje interneti. Regjistri i Compellio dhe rrjeti i tij testues blockchain ekzekutohen lokalisht, pa çelës të jashtëm API.

### 1. Hapni projektin

Për ta shkarkuar projektin për herë të parë, ekzekutoni komandat më poshtë. Nëse e keni tashmë, hapni PowerShell në dosjen që përmban `compose.yaml` dhe vazhdoni te hapi 2.

```powershell
git clone https://github.com/ertihoxha5/vertetify.git
cd vertetify
```

### 2. Nisni Compellio dhe Vertetify

Skripti i konfigurimit krijon skedarin privat `.env`, të përjashtuar nga Git, dhe ruan konfigurimin ekzistues. Skripti i Regjistrit nis shërbimet zyrtare në një projekt të veçantë Docker. Ekzekutoni komandat me radhë.

```powershell
python scripts/setup.py
docker pull ghcr.io/compellio/dcap-web:latest
powershell -ExecutionPolicy Bypass -File scripts/start_registry.ps1
docker compose -f compose.yaml -f compose.registry.yaml up -d --build --wait
```

### 3. Hapni aplikacionin dhe kontrolloni mjedisin

Hapni [Vertetify](http://127.0.0.1:8184/) dhe kontrolloni që në fund të faqes të shkruajë **Compellio · local test blockchain**. [Registry Swagger](http://127.0.0.1:18660/swagger) hap dokumentacionin lokal të API-së. Nëse shfaqet simulatori, kontrolloni që komanda e fundit e nisjes të përmbajë të dy skedarët Compose.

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

### Kontrolloni provat dhe ndalni demonstrimin

Komanda më poshtë lëshon një diplomë të re testuese dhe shfaq identifikuesin TAR, versionin dhe vlerat e kontrollit. [Udhëzuesi i Regjistrit](docs/integrations/compellio.md) shpjegon si të kontrolloni të njëjtin version drejtpërdrejt në kontratën lokale.

```powershell
docker compose exec -T web python journey.py
```

Ndalni të dy projektet duke ruajtur të dhënat për demonstrimin e radhës.

```powershell
docker compose -f compose.yaml -f compose.registry.yaml stop
docker compose -p vertetify-registry -f "$env:LOCALAPPDATA/VertetifyRegistry/docker-compose.yml" stop
```

Për zhvillim vetëm me simulator, pas hapit 1 ekzekutoni `python scripts/setup.py` dhe `docker compose up -d --build --wait`. Në fund të faqes shfaqet emërtimi i simulatorit.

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
