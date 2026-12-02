<p align="center">
  <img src="frontend/public/vertetify-logo.png" alt="Vertetify" width="270">
</p>

<p align="center"><a href="README.md"><strong>ENGLISH</strong></a> &nbsp;·&nbsp; <a href="README.sq.md">SHQIP</a></p>

<h1 align="center">Credentials you can prove.<br>Details you control.</h1>

<p align="center">
  Vertetify explores how graduates can prove a university credential without handing over the whole diploma.<br>
  The university records cryptographic evidence; the graduate grants a time-limited share; the recipient checks it.
</p>

<p align="center">
  <a href="http://127.0.0.1:8184/?how"><strong>Explore the idea</strong></a>
  &nbsp;·&nbsp;
  <a href="http://127.0.0.1:8184/?workspace"><strong>Open the workspace</strong></a>
  &nbsp;·&nbsp;
  <a href="http://127.0.0.1:8184/verify"><strong>Try the verifier</strong></a>
</p>

<p align="center"><a href="#run-locally"><strong>New here? Jump straight to local setup ↓</strong></a></p>

<p align="center"><sub>BlockJump Kosovo Open Innovation Challenges 2026 · Challenge 1: Certifications · Compellio Registry integration</sub></p>

<p align="center">
  <img src="docs/evidence/web-demo/home-1440.png" alt="Vertetify product page with a synthetic diploma preview" width="100%">
</p>

> **Prototype, not a production credential service.** Vertetify uses synthetic diplomas and fictional institutions. A successful integrity check does not establish a presenter's identity, institutional accreditation or legal recognition. The default local setup uses a clearly labeled simulator; the optional Compellio setup uses its local test blockchain.

## On this page

**[Run locally ↓](#run-locally)** · [The idea](#the-idea) · [Credential journey](#the-credential-journey) · [System design](#system-design) · [Privacy and trust boundaries](#privacy-and-trust-boundaries) · [Try the workflow](#try-the-workflow) · [Test](#test-the-project) · [Project map](#project-map)

## The idea

Diploma checks often depend on a manual request to the issuing institution. Vertetify explores a different experience: an institution registers evidence for a credential, the graduate controls a temporary share, and a recipient can check that evidence online.

| Who | What they do |
| --- | --- |
| **University registrar** | Creates and confirms a synthetic diploma for an institution. |
| **Graduate** | Reviews the diploma, selects a share, and creates a revocable link or QR code. |
| **Recipient** | Opens the link without an account and checks the current evidence. |
| **Platform operator** | Reviews institution access requests and supports the local demonstration. |

### The credential journey

```mermaid
flowchart LR
    R[University registrar] -->|issues synthetic diploma| V[Vertetify]
    V -->|registers cryptographic proof| C[Selected registry]
    G[Graduate] -->|reviews and chooses to share| V
    V -->|creates expiring share| L[Limited link or QR]
    L -->|opened by recipient| P[Public verifier]
    P -->|checks share and evidence| C
    C -->|returns registry evidence| P
    P -->|match: approved fields only| E[Recipient]
    P -.->|unavailable or mismatch: no diploma details| E
```

1. **Issue:** an authorized registrar creates and confirms a synthetic diploma.
2. **Register:** the dispatcher sends a cryptographic commitment to the configured registry and records the result.
3. **Share:** the graduate previews the permitted fields and creates a seven-day link/QR. The graduate can disable it earlier.
4. **Verify:** the recipient opens the share. Vertetify checks that it is still active and rechecks the evidence before disclosing the four permitted academic fields.

## System design

The React and TypeScript interface and FastAPI API share one origin. PostgreSQL stores the private application records and durable work state. A dispatcher handles registry writes; verification reads evidence again when a share is used.

```mermaid
flowchart TB
    subgraph People
        Registrar[University registrar]
        Graduate[Graduate]
        Recipient[Recipient]
    end

    subgraph Vertetify["Vertetify · same-origin application"]
        UI[React + TypeScript]
        API[FastAPI]
        DB[(PostgreSQL<br/>credentials · shares · queue · audit)]
        Dispatcher[Issuance dispatcher]
        Adapter{Registry adapter}
        UI <--> API
        API <--> DB
        Dispatcher <--> DB
        Dispatcher --> Adapter
    end

    Registrar --> UI
    Graduate --> UI
    Recipient -->|share link / QR| UI

    Adapter -->|default| Simulator[(Labeled local simulator)]
    Adapter -->|optional| Compellio[Compellio Registry API]
    Compellio --> Chain[(Local test blockchain)]
    API -->|fresh evidence read| Adapter
    API -->|active share + matching proof only| Recipient
```

### What gets checked

The diploma commitment and the registry record have different purposes: one binds the private academic fields to a random nonce; the other lets Vertetify check the registered payload against registry evidence. In Compellio mode, the verifier checks the relevant TAR data and local contract checksum. If the share is inactive, evidence does not match, or the provider is unavailable, the verifier withholds diploma details.

```mermaid
sequenceDiagram
    actor Registrar
    participant App as Vertetify
    participant DB as PostgreSQL
    participant Worker as Dispatcher
    participant Registry as Selected registry
    actor Graduate
    actor Recipient

    Registrar->>App: Create draft and confirm issuance
    App->>DB: Save credential and queue registration
    Worker->>DB: Claim queued work
    Worker->>Registry: Register commitment
    Registry-->>Worker: Return registry reference
    Worker->>DB: Save reference and verification state
    Graduate->>App: Create a limited share
    App->>DB: Save expiring, revocable share
    Recipient->>App: Open share link
    App->>DB: Check share is active
    App->>Registry: Read evidence again
    Registry-->>App: Return current evidence
    alt Share active and evidence matches
        App-->>Recipient: Show four permitted fields
    else Expired, disabled, mismatch, or unavailable
        App-->>Recipient: Withhold diploma details
    end
```

## Privacy and trust boundaries

| Data or control | Prototype behavior |
| --- | --- |
| Diploma details | Kept in the application database; not published as a full diploma to the registry. |
| Registry payload | Contains cryptographic proof data and registry metadata, not the graduate's name or full diploma. |
| Public projection | On a valid match, shares issuer identifier, award, programme and award date. |
| Share access | Link expires after seven days and can be disabled by the graduate sooner. |
| Verification failure | Inactive share, mismatch or unavailable evidence does not reveal diploma details. |
| Local deployment | App binds to loopback; demo accounts and institutions are synthetic. |
| Identity and accreditation | Not established by an integrity match; these need separate trusted processes. |

## Run locally

### Prerequisites

- Python **3.12**
- Docker Desktop using Linux containers, or Docker Engine
- Docker Compose **v2.20 or newer**
- Internet access for the first image build

The default simulator needs no external API key. Commands below run from a terminal in the project directory.

### 1 · Get the source

```powershell
git clone https://github.com/ertihoxha5/vertetify.git
cd vertetify
```

### 2 · Create private local settings

This creates an ignored `.env` file and a random local database password. Keep the `.env` with its database volume; do not commit or share the file.

```powershell
python scripts/setup.py
```

### 3 · Build and start the application

```powershell
docker compose up -d --build --wait
docker compose ps -a
```

The database and web app should report healthy. The one-time setup worker should exit successfully, and the dispatcher should remain running.

### 4 · Open Vertetify

- [Product overview](http://127.0.0.1:8184/)
- [Workspace sign-in](http://127.0.0.1:8184/?workspace)
- [Step-by-step product guide](http://127.0.0.1:8184/?how)
- [Public verifier](http://127.0.0.1:8184/verify)
- [Institution access](http://127.0.0.1:8184/?access)

If port `8184` is busy, set `WEB_PORT` in `.env` and restart Compose. The local database is persisted in a private Docker volume.

### Stop without deleting local data

```powershell
docker compose down
```

`docker compose down` stops and removes the app containers but preserves the database volume. Do not add `-v` unless you intend to delete that local data.

### Optional · Use the Compellio local test chain

The default startup uses the simulator. To run the separate Compellio Registry and its local blockchain, follow the [Compellio setup guide](docs/integrations/compellio.md). This is a local test environment, not a public or production chain.

## Try the workflow

1. Open [Workspace sign-in](http://127.0.0.1:8184/?workspace) and select **Registrar · Juniper Valley**.
2. In a separate terminal, retrieve the local fixture password:

   ```powershell
   docker compose exec -T web python flows.py fixture-registrar
   ```

3. Sign in, open **Issue a diploma**, create a draft and confirm issuance. Wait for its status to become **issued**.
4. Sign out and select **Graduate · Juniper Valley**. Retrieve the graduate's local password:

   ```powershell
   docker compose exec -T web python flows.py fixture-holder
   ```

5. Sign in, open the diploma and create a share. Open its link in a private browser window to verify it without a session.
6. Disable the share in the graduate wallet and reopen the same link. The verifier should withhold the diploma details.

Fixture passwords are sensitive even in a local demo. Keep command output, invitations, share links and QR codes out of screenshots and public logs. For invitation flows, other roles and detailed expected results, see the [manual testing walkthrough](docs/manual-testing.md).

## Test the project

Run the isolated end-to-end smoke suite from the repository root:

```powershell
python scripts/smoke.py
```

The script builds the frontend with strict TypeScript checks, starts an isolated Compose project and database, runs backend tests, then rehearses a simulated registration and lookup. It cleans up the temporary containers and volume on exit. The current [acceptance record](docs/progress.md) documents what has and has not been validated.

## Project map

| Path | Purpose |
| --- | --- |
| `frontend/src/` | React and TypeScript product, registrar, graduate and verifier interfaces |
| `backend/main.py` | FastAPI routes and same-origin application serving |
| `backend/issuance.py`, `dispatch.py` | Credential issuance and durable registration work |
| `backend/proof.py`, `registry.py` | Proof construction, simulator and Compellio adapter |
| `backend/store.py`, `backend/migrations/` | PostgreSQL access and versioned schema |
| `compose.yaml`, `compose.registry.yaml` | Local simulator and optional Compellio deployment |
| `scripts/smoke.py` | Isolated build, backend and simulated journey checks |

## Learn more

- [Challenge scope and requirements](docs/challenge.md)
- [Architecture and implementation decisions](docs/architecture.md)
- [Manual testing walkthrough](docs/manual-testing.md)
- [Compellio local Registry guide](docs/integrations/compellio.md)
- [Adoption hypothesis](docs/adoption.md)
- [Evidence index](docs/evidence/index.md)
- [Project progress and release gates](docs/progress.md)

---

<p align="center"><strong>Built by Erti Hoxha</strong><br><sub>BlockJump Kosovo Open Innovation Challenges 2026 · Challenge 1: Certifications</sub></p>
