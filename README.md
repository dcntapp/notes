# Notely

A small dashboard that collects our projects in one place, with links to each project's GitHub repository and live app.

- **Hosting URL:** https://notely-5b515.web.app
- **GitHub Pages:** https://dcntapp.github.io/notes/
- **Project Console:** https://console.firebase.google.com/project/notely-5b515/overview (requires project access)

## Features

- Project cards with a category label, GitHub link, and live app link
- Sign-in page that must be passed to open the dashboard, with an optional password hint saved only on the device
- Add, edit, and delete your own projects
- **Punching** page for attendance: automatic and manual punch in/out, a live timer towards 8 h 30 min, and a history with every correction and its reason (`users/{uid}/punches/{date}`)
- **Manage** page for usernames and passwords of internal applications, encrypted in the browser (AES-256-GCM, with a key derived from a master password by PBKDF2) before they reach Firestore. A forgotten master password cannot be recovered.
- Search by project title or category
- **My notes** page for private tasks and personal notes, stored per user in Firestore under `users/{uid}/notes`
- Responsive layout with a collapsible sidebar
- Refresh button that clears the browser cache storage and service workers, then reloads the app

## Projects

| Project | Category | Links |
| --- | --- | --- |
| Battery Tracking System | Hardware | [GitHub](https://github.com/dcntapp/Battery-Tracking-System) · [Live app](https://dcnt-cell-tracking.web.app/) |
| Battery Monitor System | Hardware | [GitHub](https://github.com/dcntapp/Battery-Monitor-System) · [Live app](https://dcntapp.github.io/Battery-Monitor-System/) |
| Battery BIN Generator | Engineering | [GitHub](https://github.com/dcntapp/Inventory-Number-Generator) · [Live app](https://dcntapp.github.io/Inventory-Number-Generator/) |
| Part Name Generator Tool | Engineering | [GitHub](https://github.com/dcntapp/Part-Name-Generator-Tool) · [Live app](https://dcntapp.github.io/Part-Name-Generator-Tool/generator) |
| Catalog | Catalog | [GitHub](https://github.com/dcntapp/catelog) · [Live app](https://dcntapp.github.io/catelog/) |
| Notes (this app) | Portfolio | [GitHub](https://github.com/dcntapp/notes) · [Live app](https://dcntapp.github.io/notes/) |

## Getting started

Requires Node.js 22 (the version used for deployment) and npm.

```bash
git clone https://github.com/dcntapp/notes.git
cd notes
npm install
npm run dev
```

Then open http://localhost:5173/notes/. The `/notes/` path comes from `base` in `vite.config.ts`.

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run Oxlint |

## Adding a project

Create an account or sign in, open **Projects**, and select **Add project**. Projects and notes are stored in Cloud Firestore under the user's own ID (`users/{uid}/projects` and `users/{uid}/notes`), and each user can only reach their own (see `firestore.rules`).

To give a new category its own color, add a matching `.category-<name>` rule in `src/App.css`.

## Deployment

**Firebase:** every push to `main` builds the site and deploys it to Firebase Hosting through `.github/workflows/deploy-firebase.yml`. It needs the `FIREBASE_SERVICE_ACCOUNT_NOTELY_5B515` repository secret. Firestore rules and sign-in settings are not deployed automatically. To deploy everything by hand:

```bash
npx firebase-tools login
npx firebase-tools deploy --only auth,firestore,hosting
```

**GitHub Pages:** every push to `main` builds the app and deploys it through `.github/workflows/deploy.yml`. The workflow can also be run manually from the Actions tab.

## Desktop app

The same app also runs as a Windows desktop app built with Electron. It needs an internet connection. Project links open in your default browser.

| Command | Description |
| --- | --- |
| `npm run desktop` | Build and open the desktop app |
| `npm run desktop:installer` | Build the Windows installer into `release/` |

Download the installer from [Releases](https://github.com/dcntapp/notes/releases/latest). After that, the app updates itself: it checks GitHub Releases at startup and every hour, downloads new versions in the background, and installs them when it closes. To update right away, choose **Refresh app** in the account menu.

Every push to `main` that changes the app publishes a new release through `.github/workflows/release-desktop.yml`. The version is the major and minor from `package.json` plus the workflow run number, such as `1.1.7`, so there is no version to raise by hand. The icon is `public/icon.png`.

## Tech stack

React 19, TypeScript, Vite, Tailwind CSS 4, Firebase, Electron, and Oxlint.
