# chromium-fp-build

Builds of Chromium from open source, on GitHub's own runners. Nothing here is original work: it puts three BSD-3-Clause projects together.

- branch `core`: [adryfish/fingerprint-chromium](https://github.com/adryfish/fingerprint-chromium) at a published source tag (itself based on [ungoogled-chromium](https://github.com/ungoogled-software/ungoogled-chromium)), plus the small patches listed in `patches/series`
- branch `win`: the recipe of [ungoogled-chromium-windows](https://github.com/ungoogled-software/ungoogled-chromium-windows)
- branch `mac`: the recipe of [ungoogled-chromium-macos](https://github.com/ungoogled-software/ungoogled-chromium-macos)

A tag `win-*` / `mac-*` starts a build. Licences: see `LICENSE` in each branch.
