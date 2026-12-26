# moneymonkey

## Version number

The number is in two places and must be the same in both: `APP_VER` in `index.html` and `CACHE` in `sw.js`.
The app only checks whether the two differ to know that there is an update, so a number must never be used twice.

| Raise | When | Example |
|---|---|---|
| `1.x` | People can do something they couldn't do before | 1.12 → 1.13 |
| `1.x.y` | Something that was already there is fixed or improved: bugs, layout, wording, colours, speed | 1.12 → 1.12.1 |
| `2.0` | Only when the owner asks for it | |

- Raise it once per merge to `main`, not once per commit.
- A merge with both a new feature and fixes raises `1.x`.
- After raising `1.x`, the last part starts again: 1.13, then 1.13.1, 1.13.2.
- Pick the number just before merging: run `git fetch origin main` and count on from the number `main` has then, so two branches never use the same one.
- Changes that don't affect the app, such as this file, don't raise it.
