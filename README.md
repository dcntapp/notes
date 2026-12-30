# Notely

A small dashboard that collects our projects in one place, with links to each project's GitHub repository and live app.

- **Hosting URL:** https://notely-5b515.web.app
- **GitHub Pages:** https://dcntapp.github.io/notes/
- **Project Console:** https://console.firebase.google.com/project/notely-5b515/overview (requires project access)

## Features

- Project cards with a category label, GitHub link, and live app link
- Sign-in page that must be passed to open the dashboard
- **Add project** button for approved admins
- Search by project title or category
- Responsive layout with a collapsible sidebar
- Refresh button that clears the browser cache storage and service workers, then reloads the app

The sidebar sections (Favorites, Shared, Trash, and Collections), the `⌘ K` hint, and the Help and Privacy links are placeholders for now. Sidebar counts are hardcoded.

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

Sign in, select **Add project**, and fill in the form. New projects are stored in Cloud Firestore and go to the end of the list.

Anyone can create an account and view the projects, but only approved admins can add projects. To approve someone:

1. They create an account and select **Add project**, which shows their account ID. It is also listed as User UID in the Firebase console under **Authentication → Users**.
2. In the Firebase console, under **Firestore**, add a document to the `admins` collection with that ID as the document ID. It needs no fields.

To edit or remove a project, change its document in the `projects` collection in the Firebase console:

| Field | Type | Example |
| --- | --- | --- |
| `title` | string | `My Project` |
| `category` | string | `Engineering` |
| `order` | number | `7` (position on the page) |
| `links` | array of maps | `{ label: "GitHub", url: "https://github.com/dcntapp/my-project" }` |

Only signed-in users can read this collection, and only admins can add to it from the app (see `firestore.rules`).

If the collection is empty, unreachable, or takes more than 8 seconds to respond, the app shows `defaultProjects` from `src/projects.ts`. Once the collection has any valid project, only Firestore projects are shown, so copy the default ones across first. For a new category, add a matching `.category-<name>` color in `src/App.css`.

## Deployment

**Firebase:** build and deploy the site and Firestore rules with:

```bash
npx firebase-tools login
npx firebase-tools deploy --only auth,firestore,hosting
```

**GitHub Pages:** every push to `main` builds the app and deploys it through `.github/workflows/deploy.yml`. The workflow can also be run manually from the Actions tab.

## Desktop app

The same app also runs as a Windows desktop app built with Electron. It needs an internet connection to load projects from Firestore, and shows `defaultProjects` when offline. Project links open in your default browser.

| Command | Description |
| --- | --- |
| `npm run desktop` | Build and open the desktop app |
| `npm run desktop:installer` | Build the Windows installer into `release/` |

The app does not update itself: after changing the code, raise `version` in `package.json` and build a new installer. The icon is `public/icon.png`.

## Tech stack

React 19, TypeScript, Vite, Tailwind CSS 4, Firebase, Electron, and Oxlint.
