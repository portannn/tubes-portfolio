# Tubes Portfolio — Vue 3

Interactive dark-aurora team portfolio built with **Vue 3** and **Vite**.

## Features

- **Welcome Screen**: Deep obsidian backdrop with smoky purple aurora glow, centered pill navbar (`About`, `Experience`, `Education`, `Projects`, `Skills`, `Contact`), spaced `WELCOME` hero, and `CLICK TO ENTER` button.
- **Team identity**: The welcome screen shows the team name, summary and focus from `src/data/team.js`.
- **Featured Projects**: Below the welcome screen (`PROJECTS` button or scroll). A picture-only carousel of three project screenshots in a browser or phone frame: swipe on touch screens, arrows beside the picture with a mouse, ← → keys and dots. Clicking a picture opens the project. Choose the projects and add their screenshots in `src/data/featuredProjects.js`.
- **All Projects**: From the carousel. Every member's projects as cards, with search, a member dropdown, category filters (`Web`, `Mobile`, `UI/UX`, `Backend`) and an empty state. A project's categories are its `groups` field in `src/data/characters.js`.
- **Select Your Character**: Clicking `CLICK TO ENTER` (or clicking the welcome screen) transitions smoothly to the **Select Your Character** page displaying **Dio**, **Fahmi**, **Triztan**, and **Seto**.
- **Individual Character Portfolios**: Selecting any character opens their personalized portfolio page with `About`, `Experience`, `Education`, `Projects`, `Skills`, `Certificates`, and `Contact` sections plus quick character switcher tabs.
- **Full-Page Detail Views**: Clicking `View Details` on any Experience, Project, or Certificate opens a dedicated full-page detail screen with structured sections and prev/next navigation.

## Getting Started

```bash
npm install
npm run dev
```

## Customization

Edit `src/data/characters.js` to update names, roles, bios, `avatarUrl`, experience, education, projects, skills, certificates, and contact links for each member.
