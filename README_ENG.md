# PS5 Repository List

🇫🇷 **Version française : [README.md](README.md)**

Welcome to **PS5 Repository List**, a centralized and automated platform designed to track, organize and present the essential GitHub repositories of the PS5 ecosystem (homebrews, emulators, development tools and utilities).

---

## 🔀 Differences to the original repository

This is a fork of [nexgen999/PS5-Repository-List](https://github.com/nexgen999/PS5-Repository-List). Changes:

* **Payload catalogs for [PS5 Payload Manager](https://github.com/itsPLK/ps5-payload-manager)**: every `.elf` from the latest release of each listed repository, in `json/payload_all.json` plus one file per category (`json/payload_<category>.json`).
* **Checksums and icons**: SHA-256 from GitHub's asset digest; original icons from [ps5-payloads-mirror](https://github.com/itsPLK/ps5-payloads-mirror), otherwise the owner's GitHub avatar (`json/payload_icons.json`).
* **State of the list**: a top-level `updated` in every `payload_*.json` and `package_all.json`, the UTC time (ISO 8601, `"2026-12-11T13:43:00Z"`) at which that file's content last changed. An hourly run without changes keeps it; a change of the GitHub stars alone does not count. It sits after `name` and `icons_url`, before the list; Payload Manager NG shows it under its version.
* **New entries**: an `added` field on every payload and package entry, the UTC time (ISO 8601, `"2026-12-12T00:29:17Z"`) at which the entry first appeared in the catalog, not the time of its release; a new version keeps it. The times are kept in `json/catalog-added.json` under the key `payload/<id>` or `package/<id>` (the entry's `id`, which does not carry the version), and the file is written only when an entry is new. A key stays when its entry disappears, so a repository that comes back is not new again. An entry whose `id` changes (for example an asset renamed in a release with several `.elf` files) counts as new.
* **Ports**: a `port` field (the main port the payload listens on, on the PS5), taken from the READMEs and kept in `json/repo-ports.json`. Further ports a README names with their purpose go into `more` there (`{ "port": 9162, "purpose": "screenshots and videos" }`, `protocol` optional) and into the payload as `ports`: `[{ "port": 9162, "name": "screenshots and videos" }]`, at most 8, never the main port again, a name of 1 to 60 characters. `ports` is the entry's last key, after `requires`, `recommends`, `conflicts` and `process_names`. In a repository with several payload files they go to the file that owns the main port. A protocol other than `http` goes along: the main port's as `port_protocol` next to `port` (`"port_protocol": "tcp"`), a further port's as `protocol` in its item; without it a port is `http`.
* **Firmware**: `fw_min` / `fw_max` fields (supported PS5 firmware as major*100+minor, 10.40 -> 1040), only where the author states a range; kept with the source of each statement in `json/payload-firmware.json`.
* **Dependencies**: `requires` / `recommends` lists, see [Dependencies for payload authors](#-dependencies-for-payload-authors); `conflicts` and `process_names` likewise.
* **Options dialog**: new *PS5 Payload Manager* section with all catalog URLs and copy buttons.
* **English**: English is the default UI language, the Options dialog is translated, English README and workflow.
* **Automatic upstream sync**: the hourly workflow merges new commits from the original repository before updating the data.
* **Website**: https://corgan2222.github.io/PS5-Repository-List/

Add a catalog in Payload Manager via **Settings → Manage Sources → Add Source**, e.g. `https://corgan2222.github.io/PS5-Repository-List/json/payload_all.json`:

![PS5 Payload Manager with the PS5 Payloads catalog](docs/payload-manager.webp)

---

## 🔗 Dependencies for payload authors

A catalog entry can name other payloads it needs (`requires`) or works better with (`recommends`). Payload Manager reads both lists; they are the last keys of the entry. Each item is an object:

| Field | Meaning |
|---|---|
| `id` | Catalog entry id, `[a-z0-9._-]`, 1 to 127 characters |
| `repo` | GitHub `owner/name` of the needed payload |
| `file` | Asset file name pattern, `*` is the only wildcard, no `/` or `\`; only together with `repo` |
| `min_version` | Lowest version that works, 1 to 31 characters of `[A-Za-z0-9._+-]` |
| `order` | `before` (default) or `after`: load the dependency before or after this payload |
| `note` | Short text for the user, at most 160 characters |

Every item needs `id` or `repo`. With `repo` (and `file`), the builder adds the `id` of the one catalog entry built from that repository whose file name matches; it adds none if several match. An `id` you write is kept. Unknown fields, broken items and items pointing to the entry itself are dropped; at most 8 items per entry, `requires` first.

**In your own repository**: put `ps5-payload.json` in the root of the default branch. `file` picks the release asset it applies to; the first matching item wins:

```json
{
  "payloads": [
    { "file": "my-payload*.elf",
      "requires": [ { "repo": "EchoStretch/kstuff", "file": "kstuff.elf", "min_version": "1.6" } ],
      "recommends": [ { "id": "ps5-mvfg-custom", "note": "for the in-game menu" } ] }
  ]
}
```

The file is read on the next hourly run after a push to the repository. A missing or broken file is ignored; it may be at most 64 KiB.

**Curated**: `json/payload-deps.json` in this repository, keyed by entry id, holds the same lists. A list given there replaces the project's list of the same name as a whole; an empty list removes it.

**Conflicts**: `conflicts` names payloads that must not run together with this one, two frame generation builds on one game for example. Items are written like `requires` items (`id`, or `repo` with `file`, and `note`); `min_version` and `order` do not apply and are dropped. A conflict counts both ways, so one of the two entries declaring it is enough. At most 8 items. Payload Manager NG then keeps the pair out of one autoload sequence and asks before starting one while the other runs.

```json
"conflicts": [ { "id": "ps5-mvfg-auto-mvfg120", "note": "Both are ps5-mvfg builds; only one may run." } ]
```

**Process names**: `process_names` lists the names the payload's processes run under when they differ from its file name, an auto-launcher and the payload it starts for example. At most 8 names of 1 to 31 characters of `[A-Za-z0-9._-]`. Payload Manager NG then shows the payload as running.

```json
"process_names": [ "auto-ps5-mvfg.elf", "ps5-mvfg.elf" ]
```

Both lists come after `requires` and `recommends`, as the last keys of the entry. A Payload Manager that does not know them skips them.

---

## 🌟 Project overview

The project is built around several key components:
1. **The source configuration (`repos-config.json`)**: The raw list of your repositories, sorted by categories and colors.
2. **The update script (`update-db.js`)**: An automated script (run locally or via GitHub Actions) that queries the GitHub API to fetch the latest metadata of each repository (stars, latest release, description, etc.).
3. **The generated database (`repos-database.json`)**: The final enriched file, ready to be consumed by the interface.
4. **The payload catalogs (`payload_*.json`)**: All repositories whose latest release ships `.elf` payloads, as catalogs for [PS5 Payload Manager](https://github.com/itsPLK/ps5-payload-manager) (generated by `build-payloads.js`).
5. **The web interface (`index.html`)**: The visual dashboard that lets users browse, sort and search through all listed tools.
6. **The graphical configuration manager (`tool/config_manager.py`)**: A desktop application to easily manage the configuration file without editing the JSON by hand.

---

## 📂 Repository structure

```text
├── .github/
│   └── workflows/
│       └── deploy.yml         # GitHub Actions workflow (automatic update every hour)
├── json/
│   ├── repos-config.json      # Source file containing the list of URLs and categories
│   ├── repos-database.json    # Final database, generated and updated automatically
│   ├── payload_all.json       # all .elf payloads (Payload Manager catalog)
│   ├── package_all.json       # zip packages: homebrew apps and zipped payloads (+ package_icons.json)
│   ├── payload_<category>.json # one catalog per category, e.g. payload_networking-servers.json
│   └── payload_icons.json     # icon catalog referenced by the payload catalogs
├── scripts/
│   ├── update-db.js           # Node.js script fetching the GitHub data
│   └── build-payloads.js      # Node.js script building the payload catalogs
├── tool/
│   └── config_manager.py      # Python graphical application (Tkinter) to manage the config
├── index.html                 # Main web user interface
└── README.md                  # Project documentation
```

---

## 💻 Component description

### 1. The HTML interface (`index.html`)
The web interface is the showcase of the project. It dynamically loads `repos-database.json` to display:
* A real-time search bar to filter projects.
* A card layout grouped by visual categories.
* Badges for GitHub stars, versions, and direct links to the repositories.
* A modern, responsive design (mobile and desktop).
* In **Options**, a *PS5 Payload Manager* section lists all `payload_*.json` catalog URLs with copy buttons (`assets/site-extras.js`, kept outside the prebuilt bundle so upstream updates merge cleanly). The same script translates the French texts hardcoded in the Options dialog to English; the site defaults to English until the visitor picks a language.

### 2. The JSON files (`json/`)
* **`repos-config.json`**: This is the source file you edit. It defines the **categories** (with their id, name and display color) and the list of **repositories** (GitHub URL and associated category).
* **`repos-database.json`**: Generated automatically, it contains the enriched information (statistics, latest commits, releases) ready to be displayed by the website.
* **`payload_all.json`**: Generated automatically from `repos-database.json`. One entry per `.elf` file found in a repository's latest release (name, version, download URL, description, release date, category, SHA-256 checksum, author, icon). Format: [Custom Payload Repositories](https://github.com/itsPLK/ps5-payload-manager/blob/main/CUSTOM_REPOSITORIES.md).
* **`package_all.json`**: Generated with it. One entry per zip file in a repository's latest release that holds a homebrew app (`kind: "app"`: one folder named by its title ID with `eboot.bin` and `sce_sys/param.json`, to copy to `/data/homebrew`, with `title_id`) or `.elf` payloads (`kind: "payloads"`, with their paths in `elfs`). Each entry carries the zip's `size`, its `installed_size` and, where GitHub gives one, its `sha256`. The zips are not downloaded: only their table of contents is read, and `package-cache.json` remembers what each one was. A catalog of its own, with its icons in `package_icons.json`, so a Payload Manager that only knows `.elf` payloads is never handed a zip.
* **`group`**: Every payload and package entry of a repository listed in `repos-config.json` has a `group`, the readable name of its list category (`Fan & cooling`, `Emulators`, `AI`, …), for browsing by topic. `category` stays as it is.
* **`payload_<category>.json`**: The same entries split into one file per category (`Files & Saves`, `Games`, `Loaders`, `Monitoring & Debugging`, `Networking & Servers`, `System & Jailbreak`, `Utilities & Tools`).
* **`payload_icons.json`**: Icon catalog (`icons_url` / `icon_key`). Payloads also listed in [ps5-payloads-mirror](https://github.com/itsPLK/ps5-payloads-mirror) get their original icon, all others the GitHub avatar of the repository owner.

To use a catalog, add its raw URL as a source in Payload Manager (**Settings → Manage Sources → Add Source**), e.g. `https://raw.githubusercontent.com/<owner>/PS5-Repository-List/main/json/payload_all.json`.

### 3. Scripts and workflows
* **`scripts/update-db.js`**: Node.js script that reads the configuration file, queries the GitHub API (using a token if needed to avoid rate limits) and updates the database. It queries repositories in parallel (24 simultaneous requests in the workflow) and reuses the READMEs and commits already present in `repos-database.json` as long as a repository's `pushed_at` has not changed: adding a repository to the config therefore no longer costs a full refresh.
* **`scripts/build-payloads.js`**: Node.js script that reads `repos-database.json` and writes the `json/payload_*.json` catalogs. Categories come from ps5-payloads-mirror when the repository is listed there, otherwise from a fixed mapping of the `repos-config.json` categories (`CATEGORY_MAP`). The checksum comes from GitHub's asset digest; for older assets without a digest the `.elf` is downloaded once and hashed, then reused from the previous `payload_all.json`. It also writes `json/package_all.json` from the zip assets (`scripts/zip-packages.js` reads and classifies their contents).
* **GitHub Actions (`deploy.yml`)**: An automation configured to run the update scripts **every hour** on its own. In a fork, it first takes new commits from the upstream repository (`nexgen999/PS5-Repository-List`) as one squashed commit, "Sync with upstream nexgen999/main <sha>", whose message says in English what changed (`scripts/upstream-summary.js`: repositories and categories added or removed, files changed); `.upstream-sync` keeps the last commit taken, and upstream commits that only regenerate statistics are not taken. GitHub therefore counts the fork as behind upstream although nothing is missing; on conflicts the fork's version wins (the database is regenerated right after anyway) and the fork's workflow files are kept. If data changes, a commit is automatically pushed to the repository; its message lists the new, updated and removed payloads (`scripts/commit-message.js`). The manual run accepts the `force` option (Actions tab → *Run workflow*) to ignore the cache and download everything again.

---

## 🛠️ Using the management tool (`tool/config_manager.py`)

To make your life easier and avoid syntax errors in the JSON file, a desktop application is available in the `tool/` folder.

### Requirements
* Python 3 installed on your machine.

### Launching the tool
From the project root, run:

```bash
python tool/config_manager.py
```

### Tool features:
* **Categories tab**: Add, edit or delete categories and customize their hexadecimal color code with a visual picker.
* **Repositories tab**: Add new GitHub links, assign them to existing categories via a drop-down menu, edit or delete entries in one click.
* **Centralized saving**: A global button instantly writes the changes to `json/repos-config.json`.
