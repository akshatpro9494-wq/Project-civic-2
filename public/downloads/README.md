# Browser Extension Packages Directory

Place the compiled Manifest V3 browser extension ZIP packages here when ready for distribution:

- `civic-opera-gx.zip` — Opera GX companion extension package
- `civic-chrome.zip` — Google Chrome companion extension package
- `civic-edge.zip` — Microsoft Edge companion extension package

Files in `public/downloads/` are copied to `dist/downloads/` during `vite build` and served statically at `/downloads/<filename>.zip`.
