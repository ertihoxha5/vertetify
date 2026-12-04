<p align="center"><img src="frontend/public/vertetify-logo.png" alt="Vertetify" width="290"></p>

<p align="center">
  <a href="./README.md"><img src="docs/assets/lang-en.svg" alt="English" width="64" height="30"></a>
  <a href="./README.sq.md"><img src="docs/assets/lang-sq.svg" alt="Shqip" width="54" height="30"></a>
</p>

# A university diploma an employer can verify

Built for **BlockJump Kosovo 2026 · Challenge 1 (Certifications)**, Vertetify lets a university issue a digital diploma, a graduate share it, and an employer check it without an account or a call to the registrar.

The graduate sends a link or QR code that expires after seven days and can be disabled sooner. When the evidence matches, the recipient sees the issuing institution’s identifier, award, programme and award date. The graduate’s name and full diploma stay in the university workspace and graduate wallet. The demo uses fictional institutions and synthetic records.

**For judges** · [Watch the demo](docs/submission/demo.mp4) · [Read the project report](docs/submission/report.pdf) · [Inspect a recorded Registry check](docs/evidence/compellio-local.md)

## Run the jury demo on Windows

Use Git, Python 3.12, PowerShell and Docker Desktop running Linux containers with Compose v2.20 or newer. The first build requires internet access. The Compellio Registry and its test blockchain run locally without an external API key.

### 1. Open the project

Run these commands for a fresh checkout. If you already have the repository, open PowerShell in the folder containing `compose.yaml` and continue at step 2.

```powershell
git clone https://github.com/ertihoxha5/vertetify.git
cd vertetify
```

### 2. Start Compellio and Vertetify

The setup script creates private settings in the ignored `.env` file and preserves existing settings. The Registry helper starts the official services in a separate Docker project. Run each command in order.

```powershell
python scripts/setup.py
docker pull ghcr.io/compellio/dcap-web:latest
powershell -ExecutionPolicy Bypass -File scripts/start_registry.ps1
docker compose -f compose.yaml -f compose.registry.yaml up -d --build --wait
```

### 3. Open the app and confirm the environment

Open [Vertetify](http://127.0.0.1:8184/) and look for **Compellio · local test blockchain** in the footer. [Registry Swagger](http://127.0.0.1:18660/swagger) opens the local API documentation. If the footer shows the simulator, check that the final startup command included both Compose files.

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

### Check the evidence and stop the demo

For a fresh automated issuance, run the command below. It prints the TAR ID, version and checksums. The [Registry guide](docs/integrations/compellio.md) shows how to check the same version directly against the local contract.

```powershell
docker compose exec -T web python journey.py
```

Stop both projects and retain their data for the next run.

```powershell
docker compose -f compose.yaml -f compose.registry.yaml stop
docker compose -p vertetify-registry -f "$env:LOCALAPPDATA/VertetifyRegistry/docker-compose.yml" stop
```

For a simulator-only development session after step 1, run `python scripts/setup.py` and `docker compose up -d --build --wait`. The footer identifies the simulator.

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
