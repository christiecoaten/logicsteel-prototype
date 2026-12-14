# LogicSteel prototype – happy flow

An interactive HTML prototype of the LogicSteel nesting flow, made for usability testing.
It runs entirely in the browser: no build step, no server-side code and no real data.

## Run it locally

Browsers block ES modules from `file://`, so serve the folder over HTTP:

```bash
cd logicsteel-prototype
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Publish with GitHub Pages

1. Push this folder to a GitHub repository. `index.html` must be at the repository root, or in `/docs`.
2. In the repository, go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, pick `main` and `/ (root)`, then click **Save**.

## What's in the flow

Name screen → Welcome → create a project (simulated upload) → Overview → BOM → set up nesting → nesting animation → nesting job → Approve → Send files to machine.

You can also try the Model (3D) tab, imports, project settings, notifications and the user menu.

## Files

| File | What it holds |
|---|---|
| `index.html` | Entry point; loads the scripts in order |
| `styles.css` | All styles, including the responsive breakpoints |
| `data.js` | Mock project data, stock, suppliers, icons and nesting maths |
| `illus.js` | Line-art illustrations (welcome, nesting, settings, empty bell) |
| `app-core.js` | State, shell, side nav, projects, overview and modals |
| `app-bom.js` | BOM tables, filters, selection and the nesting jobs list |
| `app-nest.js` | Nest set-up, the progress modal, job detail and the celebration |
| `app-model.js` | Model tab and drawer |
| `app-import.js` | Importing files and deleting parts |
| `app-account.js` | User menu, notifications, settings placeholder and log out |
| `model.js` | three.js 3D hall (ES module) |
| `vendor/` | three.js r170 and OrbitControls (MIT licence) |
| `fonts/` | Noto Sans and Saira Semi Condensed, from @fontsource (SIL Open Font License) |

## Notes

- Stratum isn't available on the web, so headings use Saira Semi Condensed 800 instead.
- Design decisions are recorded in the "Unified User Experience" Claude project (`unified-ux-design-system-decisions.md`).
