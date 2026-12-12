# PS5 Repository List

🇬🇧 **English version: [README_ENG.md](README_ENG.md)**

Bienvenue sur le dépôt **PS5 Repository List**, une plateforme centralisée et automatisée conçue pour suivre, organiser et présenter les dépôts GitHub essentiels de l'écosystème PS5 (homebrews, émulateurs, outils de développement et utilitaires).

---

## 🔀 Différences avec le dépôt original

Ce dépôt est un fork de [nexgen999/PS5-Repository-List](https://github.com/nexgen999/PS5-Repository-List). Modifications :

* **Catalogues de payloads pour [PS5 Payload Manager](https://github.com/itsPLK/ps5-payload-manager)** : chaque `.elf` de la dernière release de chaque dépôt listé, dans `json/payload_all.json` et un fichier par catégorie (`json/payload_<catégorie>.json`).
* **Checksums et icônes** : SHA-256 issu du digest GitHub ; icônes originales de [ps5-payloads-mirror](https://github.com/itsPLK/ps5-payloads-mirror), sinon l'avatar GitHub du propriétaire (`json/payload_icons.json`).
* **État de la liste** : une clé `updated` au premier niveau de chaque `payload_*.json` et de `package_all.json`, l'heure UTC (ISO 8601, `"2026-12-11T13:43:00Z"`) du dernier changement de contenu du fichier. Un passage horaire sans changement la conserve ; un changement des seules étoiles GitHub ne compte pas. Elle se place après `name` et `icons_url`, avant la liste ; Payload Manager NG l'affiche sous sa version.
* **Nouvelles entrées** : un champ `added` sur chaque entrée de payload et de paquet, l'heure UTC (ISO 8601, `"2026-12-12T00:29:17Z"`) à laquelle l'entrée est apparue pour la première fois dans le catalogue, et non la date de sa version ; une nouvelle version la conserve. Les heures sont gardées dans `json/catalog-added.json` sous la clé `payload/<id>` ou `package/<id>` (l'`id` de l'entrée, qui ne contient pas la version) ; le fichier n'est réécrit que lorsqu'une entrée est nouvelle. Une clé reste quand son entrée disparaît : un dépôt qui revient n'est pas de nouveau nouveau.
* **Ports** : champ `port` (port d'écoute principal du payload sur la PS5), relevé dans les README et maintenu dans `json/repo-ports.json`. Les autres ports qu'un README nomme avec leur usage vont dans `more` (`{ "port": 9162, "purpose": "screenshots and videos" }`, `protocol` facultatif) et dans le payload sous `ports` : `[{ "port": 9162, "name": "screenshots and videos" }]`, 8 au plus, jamais le port principal, un nom de 1 à 60 caractères. `ports` est la dernière clé de l'entrée, après `requires`, `recommends`, `conflicts` et `process_names`. Dans un dépôt à plusieurs fichiers payload, ils vont au fichier qui porte le port principal. Un protocole autre que `http` est repris : celui du port principal en `port_protocol` à côté de `port` (`"port_protocol": "tcp"`), celui d'un autre port en `protocol` dans son élément ; sans lui, un port est `http`.
* **Firmware** : champs `fw_min` / `fw_max` (firmware PS5 pris en charge, majeur*100+mineur, 10.40 -> 1040), uniquement quand l'auteur indique une plage ; maintenus avec la source de chaque indication dans `json/payload-firmware.json`.
* **Dépendances** : listes `requires` / `recommends`, voir [Dépendances pour les auteurs de payloads](#-dépendances-pour-les-auteurs-de-payloads) ; de même `conflicts` et `process_names`.
* **Fenêtre Options** : nouvelle section *PS5 Payload Manager* avec toutes les URL des catalogues et des boutons de copie.
* **Anglais** : l'anglais est la langue par défaut de l'interface, la fenêtre Options est traduite, README et workflow en anglais.
* **Synchronisation automatique avec l'upstream** : le workflow horaire fusionne les nouveaux commits du dépôt original avant de mettre à jour les données.
* **Site web** : https://corgan2222.github.io/PS5-Repository-List/

Ajoutez un catalogue dans Payload Manager via **Settings → Manage Sources → Add Source**, par ex. `https://corgan2222.github.io/PS5-Repository-List/json/payload_all.json` :

![PS5 Payload Manager avec le catalogue PS5 Payloads](docs/payload-manager.webp)

---

## 🔗 Dépendances pour les auteurs de payloads

Une entrée du catalogue peut nommer d'autres payloads dont elle a besoin (`requires`) ou qui l'améliorent (`recommends`). Payload Manager lit les deux listes ; ce sont les dernières clés de l'entrée. Chaque élément est un objet :

| Champ | Signification |
|---|---|
| `id` | Id d'une entrée du catalogue, `[a-z0-9._-]`, 1 à 127 caractères |
| `repo` | `owner/name` GitHub du payload requis |
| `file` | Motif du nom de fichier de l'asset, `*` est le seul joker, sans `/` ni `\` ; uniquement avec `repo` |
| `min_version` | Plus petite version qui fonctionne, 1 à 31 caractères parmi `[A-Za-z0-9._+-]` |
| `order` | `before` (par défaut) ou `after` : charger la dépendance avant ou après ce payload |
| `note` | Court texte pour l'utilisateur, 160 caractères au plus |

Chaque élément a besoin de `id` ou de `repo`. Avec `repo` (et `file`), le générateur ajoute l'`id` de l'unique entrée du catalogue construite depuis ce dépôt dont le nom de fichier correspond ; il n'en ajoute aucun si plusieurs correspondent. Un `id` écrit par l'auteur est conservé. Les champs inconnus, les éléments invalides et ceux qui pointent vers l'entrée elle-même sont retirés ; 8 éléments au plus par entrée, `requires` d'abord.

**Dans votre propre dépôt** : placez `ps5-payload.json` à la racine de la branche par défaut. `file` choisit l'asset de la release concerné ; le premier élément qui correspond l'emporte :

```json
{
  "payloads": [
    { "file": "my-payload*.elf",
      "requires": [ { "repo": "EchoStretch/kstuff", "file": "kstuff.elf", "min_version": "1.6" } ],
      "recommends": [ { "id": "ps5-mvfg-custom", "note": "for the in-game menu" } ] }
  ]
}
```

Le fichier est lu au prochain passage horaire après un push sur le dépôt. Un fichier absent ou invalide est ignoré ; il fait 64 Kio au plus.

**Liste maintenue ici** : `json/payload-deps.json` dans ce dépôt, indexé par id d'entrée, contient les mêmes listes. Une liste donnée là remplace en entier la liste du même nom du projet ; une liste vide la supprime.

**Conflits** : `conflicts` nomme les payloads qui ne doivent pas tourner en même temps que celui-ci, par exemple deux builds de génération d'images sur un même jeu. Les éléments s'écrivent comme ceux de `requires` (`id`, ou `repo` avec `file`, et `note`) ; `min_version` et `order` ne s'appliquent pas et sont retirés. Un conflit vaut dans les deux sens : il suffit qu'une des deux entrées le déclare. 8 éléments au plus. Payload Manager NG garde alors la paire hors d'une même séquence d'autoload et demande avant d'en lancer un pendant que l'autre tourne.

```json
"conflicts": [ { "id": "ps5-mvfg-auto-mvfg120", "note": "Both are ps5-mvfg builds; only one may run." } ]
```

**Noms de processus** : `process_names` liste les noms sous lesquels tournent les processus du payload quand ils diffèrent du nom de fichier, par exemple un lanceur automatique et le payload qu'il démarre. 8 noms au plus, de 1 à 31 caractères `[A-Za-z0-9._-]`. Payload Manager NG affiche alors le payload comme lancé.

```json
"process_names": [ "auto-ps5-mvfg.elf", "ps5-mvfg.elf" ]
```

Les deux listes viennent après `requires` et `recommends`, comme dernières clés de l'entrée. Un Payload Manager qui ne les connaît pas les ignore.

---

## 🌟 Vue d'ensemble du projet

Le projet s'articule autour de plusieurs composants clés :
1. **La configuration des sources (`repos-config.json`)** : La liste brute de vos dépôts classés par catégories et couleurs.
2. **Le script de mise à jour (`update-db.js`)** : Un script automatisé (exécuté localement ou via GitHub Actions) qui interroge l'API GitHub pour récupérer les dernières métadonnées de chaque dépôt (étoiles, dernière version, description, etc.).
3. **La base de données générée (`repos-database.json`)** : Le fichier final enrichi et prêt à être consommé par l'interface.
4. **L'interface Web (`index.html`)** : Le tableau de bord visuel permettant aux utilisateurs de naviguer, trier et rechercher parmi tous les outils répertoriés.
5. **Le gestionnaire de configuration graphique (`tools/config_manager.py`)** : Une application de bureau pour administrer facilement le fichier de configuration sans manipuler directement le JSON.

---

## 📂 Structure du dépôt

```text
├── .github/
│   └── workflows/
│       └── deploy.yml         # Workflow GitHub Actions (mise à jour automatique toutes les heures)
├── json/
│   ├── repos-config.json      # Fichier source contenant la liste des URLs et des catégories
│   └── repos-database.json    # Base de données finale générée et mise à jour automatiquement
├── scripts/
│   └── update-db.js           # Script Node.js de récupération des données GitHub
├── tools/
│   └── config_manager.py      # Application graphique Python (Tkinter) pour gérer la config
├── index.html                 # Interface utilisateur web principale
└── README.md                  # Documentation du projet
```

---

## 💻 Description des composants

### 1. L'interface HTML (`index.html`)
L'interface web sert de vitrine au projet. Elle charge dynamiquement le fichier `repos-database.json` pour afficher :
* Une barre de recherche en temps réel pour filtrer les projets.
* Un affichage par cartes (cards) regroupées par catégories visuelles.
* Des badges pour les étoiles GitHub, les versions, et les liens directs vers les dépôts.
* Un design moderne et responsive (adapté mobile et bureau).

### 2. Les fichiers JSON (`json/`)
* **`repos-config.json`** : C'est le fichier source que vous éditez. Il définit les **catégories** (avec leur identifiant, nom et couleur d'affichage) et la liste des **dépôts** (URL GitHub et catégorie associée).
* **`repos-database.json`** : Généré automatiquement, il contient les informations enrichies (statistiques, derniers commits, releases) prêtes à être affichées par le site web.

### 3. Les scripts et workflows
* **`scripts/update-db.js`** : Script Node.js qui lit le fichier de configuration, interroge l'API GitHub (avec gestion des tokens si nécessaire pour éviter les limites de taux) et met à jour la base de données. Il interroge les dépôts en parallèle (24 requêtes simultanées dans le workflow) et réutilise les README et commits déjà présents dans `repos-database.json` tant que le `pushed_at` d'un dépôt n'a pas changé : ajouter un dépôt à la config ne coûte donc plus un rafraîchissement complet.
* **GitHub Actions (`deploy.yml`)** : Un automatisme configuré pour lancer le script de mise à jour **toutes les heures** de manière autonome. Si des données changent, un commit est automatiquement effectué sur le dépôt ; son message (en anglais) liste les payloads nouveaux, mis à jour et retirés (`scripts/commit-message.js`). Les commits de l'upstream sont repris en un seul commit, « Sync with upstream nexgen999/main <sha> », dont le message résume en anglais ce qui a changé (`scripts/upstream-summary.js`) ; `.upstream-sync` garde le dernier commit repris. Les mises à jour de statistiques seules ne sont pas reprises. Le lancement manuel accepte l'option `force` (onglet Actions → *Run workflow*) pour ignorer le cache et tout retélécharger.

---

## 🛠️ Utilisation de l'outil de gestion (`tools/config_manager.py`)

Pour vous faciliter la vie et éviter les erreurs de syntaxe dans le fichier JSON, une application de bureau a été placée dans le dossier `tools/`.

### Prérequis
* Python 3 installé sur votre machine.

### Lancement de l'outil
Depuis la racine du projet, lancez la commande suivante :

```bash
python tools/config_manager.py
```

### Fonctionnalités de l'outil :
* **Onglet Catégories** : Ajoutez, modifiez ou supprimez des catégories et personnalisez leur code couleur hexadécimal à l'aide d'un sélecteur visuel.
* **Onglet Dépôts** : Ajoutez de nouveaux liens GitHub, associez-les aux catégories existantes via un menu déroulant, modifiez ou supprimez des entrées en un clic.
* **Sauvegarde centralisée** : Un bouton global permet d'écrire instantanément les modifications dans `json/repos-config.json`.
