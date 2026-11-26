# Cúpla Ceist

Daily puzzles with an Irish twist: **Focal** (word game), **Contae** (guess the county) and **Ceangail** (connections).

CSC1019 Advanced Web Design, Assignment 2 group project.

## How to run it

The games load their puzzles from the `data/` folder, and browsers block that when you double-click an HTML file.

1. Open this folder in VS Code.
2. Right-click `index.html` and choose **Open with Live Server**.

## Project structure

| Folder | What's in it |
|---|---|
| `*.html` | One file per page |
| `css/variables.css` | Colours, fonts and spacing. Use these variables everywhere |
| `css/base.css` | Shared styles: header, footer, buttons, cards, home page |
| `css/games.css` | Styles for the three games |
| `js/daily.js` | Works out today's puzzle number from the date |
| `js/stats.js` | Saves results and streaks in localStorage |
| `js/main.js` | Mobile menu, streak badge, toast messages, loading JSON |
| `js/home.js`, `focal.js`, `contae.js`, `ceangail.js` | Page-specific code |
| `data/` | Words, counties, connection puzzles, leaderboard, products and blog posts |
| `images/counties/` | County outlines used by Contae |

## Credits

- County outlines: adapted from "Counties of the island of Ireland.svg" (User:AxG) and the "Island of Ireland location map" series (Mabuska, based on work by NordNordWest), Wikimedia Commons, licensed CC BY-SA 3.0. Our adapted outlines are shared under the same licence.
- Valid word list for Focal: `word-list` by Sindre Sorhus (MIT licence).
- Fonts: Fredoka and Nunito from Google Fonts (SIL Open Font License).
- Game formats inspired by Wordle, Worldle, NYT Connections and Foclach.
