# HRSI INTRA

Tampermonkey userscript — automates supplier data workflows across internal supplier management, ticket, and Airtable tools.

## What It Does

One floating UI injected across 4 tools — no page switching needed:

| Tool | Page | Feature |
|---|---|---|
| SIM (ticket tool) | `t.corp.amazon.com/*` | Extract SIM data → pass to Rosebread |
| Rosebread (supplier tool) | `rosebread.*` | Auto-fill Site / Company creation forms, import contacts, add BU, push to CCT or Airtable |
| Vici / CCT | `*.vici.pars.*` | Auto-populate case creation form from Rosebread data |
| Airtable | `airtable.com/*` | Paste collected audit data into the correct view |

### Core Workflows

- **SIM → RB**: Extracts company/site/country/BU from a SIM ticket's markdown preview and pre-fills the Rosebread site or company creation form
- **RB → CCT**: Collects audit data from a Rosebread audit page and creates a CCT case in Vici, including phonetool-enriched contact info
- **RB → Airtable**: Collects audit data and opens the correct Airtable view, then pastes values with one click
- **Import Contacts**: Parses the Rosebread contacts table and adds both internal (login) and external (name/email) contacts automatically
- **Add BU**: Opens the BU modal and fills business unit, production status, and strategic supplier fields from stored SIM data

## Requirements

- [Tampermonkey](https://www.tampermonkey.net/) browser extension (Chrome / Firefox)
- Access to your internal supplier management, ticket, and Vici tool instances

## Installation

1. Open Tampermonkey → **Create a new script**
2. Paste the contents of `hrsi-intra.user.js`
3. Update the URL constants at the top of the script (see Configuration below)
4. Update the `@match` directives in the header to match your internal tool domains
5. Save — the script is active immediately

## Configuration

Before using, update the constants near the top of the script (just inside the IIFE):

| Constant | Description |
|---|---|
| `SIM_TOOL_BASE_URL` | Base URL of your internal ticket / SIM tool |
| `ROSEBREAD_BASE_URL` | Base URL of your supplier management (Rosebread) tool |
| `VICI_CREATE_CASE_URL` | Vici case creation endpoint |
| `PHONETOOL_API_URL` | Internal people directory API base URL (for contact enrichment) |
| `AIRTABLE_QIMA_URL` | Your QIMA Airtable view URL |
| `AIRTABLE_ARCHE_URL` | Your Arche Advisors Airtable view URL |
| `AIRTABLE_BUREAU_URL` | Your Bureau Veritas Airtable view URL |
| `AIRTABLE_EUROFINS_URL` | Your Eurofins Airtable view URL |

Also update the `@match` header lines to match your actual tool domains.

### organizationMapping

The `CONFIG.organizationMapping` block maps audit company names to their marketplace/organization identifiers.
Update these to match your internal system's identifiers if they differ.

## Usage

### SIM → Rosebread

1. Open a SIM ticket that has a markdown preview with company/site data
2. The floating **HRSI INTRA** panel appears top-right
3. Click **Extract & Send to RB** → choose Site or Company creation → click **Proceed**
4. A Rosebread tab opens with fields pre-filled

### Rosebread

The **RB Suite** panel appears bottom-right on Rosebread pages with:

- **Import Contacts** — reads the contacts table and adds all internal/external contacts
- **Add BU** — fills the BU modal from stored SIM data
- **RB to CCT** — collects audit data and navigates to Vici case creation
- **RB to Airtable** — collects audit data and opens the matching Airtable view
- **Clear Data** — resets all stored SIM data (useful between tickets)

### Airtable

After **RB to Airtable** opens the Airtable view, a **Paste Values from Rosebread** button appears.
Open or create the target record, then click Paste — fields are filled automatically.

## Notes

- Data is stored in Tampermonkey's `GM_setValue` / `GM_getValue` — scoped to the script, never sent externally
- Country dropdowns use multi-strategy Select2 handling (programmatic → click → fallback) for reliability
- Phonetool enrichment calls the internal people directory API to resolve manager names and emails
- The script exits early if loaded in an iframe (`window !== window.top`) to avoid double-injection
- jQuery is loaded via `@require` from the public CDN; if your environment blocks external CDNs, bundle it locally

## Project Structure

```
hrsi-intra/
├── hrsi-intra.user.js    # Main userscript
├── screenshots/
│   └── README.md         # UI screenshots
├── README.md
└── LICENSE
```

## License

MIT — see [LICENSE](LICENSE)
