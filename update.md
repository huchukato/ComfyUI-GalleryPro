# Update Log


## 2.7.8

- Read A1111/Civitai generation info: files saved by Pixaroma-style nodes (or any "parameters" chunk / JPEG UserComment) now populate Model, prompts, Sampler, Scheduler, Steps, CFG, Seed and LoRAs in the info panel

## 2.7.7

- Fix delete/move being denied for files inside symlinked folders: the access check now runs on the path as served (consistent with follow_symlinks), while still blocking traversal outside the gallery root
- Fix a startup race where watchdog events fired before the initial scan could re-create already-deleted files in the UI

## 2.7.6

- Fix deleted files reappearing in the gallery: scan results no longer keep ghost entries for files removed mid-scan, and the UI refreshes right after a delete batch
- Fix watchdog tracking drift: filesystem events arriving during a running scan now queue a follow-up rescan instead of being dropped
- Fix `use_polling_observer` setting selecting the wrong observer implementation
- Fix delete endpoint returning 500 instead of 403 for paths outside the gallery root

## 2.7.5

- Gallery fullscreen: new toggle in the header expands the gallery to the whole viewport (drag and resize disabled while maximized)
- Thumbnail zoom: −/+ buttons in the header scale the grid thumbnails from 150 to 700 px, persisted in settings
- The publish workflow now builds the web bundle before publishing, so registry releases always ship the current UI

## 2.7.4

- Version bump only — the UI changes of this release cycle shipped in 2.7.5
