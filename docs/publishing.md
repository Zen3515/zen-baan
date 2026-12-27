# Publishing Zen Baan

Zen Baan ships as one [custom integration](https://contributors.home-assistant.io/marketplace/guides/integrations/). The dashboard bundle belongs in `custom_components/zen_baan/www/`. Install Studio separately in Blender. Keep every real house outside both source repositories.

## Repository setup

1. Use a public GitHub repository named `Zen3515/zen-baan`. If the name changes, update the manifest, README links and badges together. Enable issues, add a description and set topics such as `home-assistant`, `hacs`, `home-assistant-custom-component` and `floorplan`. Keep the [GPL-3.0-or-later license](../LICENSE) identical at the repository root and in the integration folder. Retain the Three.js notice in the compiled code.
2. Check `git status --short --untracked-files=all` and the staged diff. Only the fictional Courtyard example belongs in Git. Exclude recordings, camera views, real floor plans, private house packages and Home Assistant credentials.
3. Run the [development checks](development.md). Commit the source, lockfile and **all** current JS files under `www/`. Push `main` and check that Marketplace, Hassfest and the test job pass. The [workflow](../.github/workflows/validate.yml) checks pull requests and branch pushes without publishing.

## Publish from a tag

From the tested commit on `main`, push a new `vYYYY.M.PATCH` tag. Use a four-digit year, a month from 1 to 12 and a nonnegative patch number. Write the numbers without leading zeros. For example, the next release after `v2026.12.1` could be `v2026.12.2` or `v2027.1.0`.

```sh
git tag v2026.12.1
git push origin v2026.12.1
```

GitHub Actions keeps the `v` on the GitHub release and writes `2026.12.1` into the integration manifest, package metadata and root lockfile entries in the runner checkout. There is no version bump commit. Untagged builds use the checked-in development versions.

The workflow checks the manifest inside each ZIP before uploading. Publication waits for Marketplace validation, Hassfest and tests. The release job uses the built-in GitHub token to publish both installers with generated release notes. Branch pushes, pull requests and manual workflow runs only validate and build. A release of Zen Baan Studio is independent and optional.

## Installers

| Release asset | Extracted by | ZIP root |
| --- | --- | --- |
| `zen_baan.zip` | Home Assistant Marketplace or HACS | `manifest.json`, Python modules, translations, brand images and `www/` |
| `zen-baan-manual.zip` | User in the configuration directory | `custom_components/zen_baan/` |

The manual ZIP has the local build name `zen-baan.zip`. Keep the Marketplace filename identical to [hacs.json](../hacs.json). The [release guide](https://contributors.home-assistant.io/marketplace/guides/releases/) explains why the ZIP needs a published GitHub release. The README download counter totals GitHub release asset downloads across versions, including repeated downloads. It cannot count unique installations.

## Check the release

Open **Settings → Marketplace → Add from link** and enter `https://github.com/Zen3515/zen-baan`. Use the **Integration** category. An administrator needs a GitHub connection for custom repositories. On Home Assistant through 2026.10 use HACS instead. Verify setup and load the Courtyard example in a test dashboard. Updates replace the integration folder and leave `/config/zen_baan/` intact.

For discovery without a link, follow the [catalog submission guide](https://contributors.home-assistant.io/marketplace/guides/catalog/). The catalog is a separate review in `hacs/default`. Wait until the repository meets the submission requirements and include links to the latest release and passing checks.
