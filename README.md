<p align="center">
  <img src="frontend/public/vertetify-logo.png" alt="Vertetify" width="260">
</p>

<p align="center"><a href="README.md"><strong>English</strong></a> &nbsp;|&nbsp; <a href="README.sq.md">Shqip</a></p>

<h1 align="center">Digital diplomas. Verifiable by anyone.</h1>

Vertetify is a proof of concept for issuing digital university diplomas and checking their integrity online. A graduate shares a limited link or QR code; a recipient can verify the evidence without receiving the graduate's full private record.

**The idea in one line:** universities issue → graduates choose what to share → anyone can verify.

| Challenge | Registry integration | Demo |
| --- | --- | --- |
| BlockJump Kosovo Open Innovation Challenges 2026 · Challenge 1: Certifications | Compellio Registry API and local test-chain integration | [Open the local workspace](http://127.0.0.1:8184/?workspace) · [See how it works](http://127.0.0.1:8184/?how) |

> **Demonstration boundary:** the project uses synthetic diplomas and fictional institutions. A successful integrity check is not proof of a person's identity, institutional accreditation or legal recognition. The default local run uses a labeled simulator; the optional Compellio setup uses its local test blockchain.

## How it works

1. **Issue:** an authorized university registrar creates a synthetic diploma.
2. **Register proof:** Vertetify stores the diploma privately and registers a cryptographic commitment through the selected registry.
3. **Choose and share:** the graduate previews the permitted details and creates an expiring QR/link.
4. **Verify:** a recipient opens the link; Vertetify checks that it is active and compares the diploma evidence again before showing the allowed fields.

The diploma's personal details stay in the application database. The registry receives proof data, not the graduate's name or full diploma. See [the architecture overview](docs/architecture.md) and [privacy guide](http://127.0.0.1:8184/?page=privacy).

## Run the project locally

You need **Python 3.12**, **Docker Desktop with Linux containers** (or Docker Engine), and **Docker Compose v2.20 or newer**. The first build needs internet access to download images and dependencies. No external API key is needed for the default simulator.

1. **Get the code** and open a terminal in the project folder:

   ```powershell
   git clone https://github.com/ertihoxha5/vertetify.git
   cd vertetify
   ```

2. **Create local settings.** This creates an ignored `.env` file and a random database password. Keep the `.env` and its database volume together.

   ```powershell
   python scripts/setup.py
   ```

3. **Build and start** the database and application. Wait for the health checks to pass:

   ```powershell
   docker compose up -d --build --wait
   docker compose ps -a
   ```

4. **Open the app:** [http://127.0.0.1:8184](http://127.0.0.1:8184). The workspace sign-in, product guide, institution access and public verifier are served from the same local app:

   - [Workspace sign-in](http://127.0.0.1:8184/?workspace)
   - [How it works](http://127.0.0.1:8184/?how)
   - [Public diploma verifier](http://127.0.0.1:8184/verify)
   - [Request institution access](http://127.0.0.1:8184/?access)

To try a fixture account, select its role on the sign-in page. In a separate terminal, retrieve its local password with the matching command, for example:

```powershell
docker compose exec -T web python flows.py fixture-registrar
docker compose exec -T web python flows.py fixture-holder
```

Treat the output as a password: keep it private and out of screenshots. The registrar can issue a synthetic diploma; the graduate can create a share; open that share in a signed-out or private browser window to verify it. The [manual walkthrough](docs/manual-testing.md) covers the full flow, invitations, expected results and test accounts.

Stop the app without deleting its data:

```powershell
docker compose down
```

The service binds to loopback only. If port `8184` is busy, change `WEB_PORT` in `.env` and restart Compose. For the separate Compellio Registry and local blockchain, follow the [Compellio setup guide](docs/integrations/compellio.md); use the [simulator](compose.yaml) for a quick first run.

## Verify the build

Run the isolated smoke suite from the repository root:

```powershell
python scripts/smoke.py
```

It builds the frontend with strict TypeScript checks, starts an isolated database, runs backend tests and exercises a simulated issuance-and-verification journey. It cleans up the temporary containers and volume when finished. For current acceptance notes and known release gates, see [project progress](docs/progress.md).

## Project resources

- [Competition brief and requirements](docs/challenge.md)
- [Architecture](docs/architecture.md)
- [Manual testing walkthrough](docs/manual-testing.md)
- [Compellio integration guide](docs/integrations/compellio.md)
- [Demo video](docs/submission/demo.mp4) · [Competition report](docs/submission/report.pdf)
- [Evidence index](docs/evidence/index.md)

Built by Erti Hoxha.
