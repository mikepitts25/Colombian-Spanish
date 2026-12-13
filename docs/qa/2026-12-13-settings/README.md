# Settings review, December 13, 2026

The main usability issue was finding the right action. A learner who opened the app in the wrong language had to recognize a translated row and guess that tapping it would switch languages. Four similar backup actions offered different levels of protection. The restore preview placed the broadest replacement first.

| Area                                    | Decision                                                                                                           | What to check                                                                                                            |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| App language · Idioma de la app         | Put Español and English first. A checkmark and selected state identify the saved choice.                           | Select the other language, reopen the app and confirm that navigation labels changed while lesson content stayed intact. |
| Learning · Aprendizaje                  | Show level and study time separately from the daily goal and new-card limit. Keep reminders nearby.                | Change the plan or limits and return. The summary should reflect the saved values.                                       |
| Appearance & audio · Apariencia y audio | Keep theme and playback controls together.                                                                         | Check the current theme and appearance. Open audio settings to adjust speed and automatic playback.                      |
| Library · Biblioteca                    | Group deck management with access to the full library. Mention purchase restoration in the store version.          | Confirm each row opens the intended screen. Opening the library must not initiate a purchase.                            |
| Backups · Copias de seguridad           | Lead with files because they include settings and progress. Keep clipboard compatibility behind an expandable row. | Preview a file, check that adding cards comes first and cancel each replacement without changing data.                   |
| Help & privacy · Ayuda y privacidad     | Mark email and privacy as links. Keep the version available for support in a static footer.                        | Check both links and read the installed version and build.                                                               |

The visual review covers the Settings menu on an isolated iPhone 13 mini simulator with English and Spanish, Classic and Barrio Light, default text and Accessibility Large. A temporary launch harness selects the tab, locale, theme and scroll position. Simulator build numbers are local. The harness is excluded from production.

Automated coverage includes the seven navigation destinations in both languages, saved values, failures and retries, clipboard compatibility, backup confirmation and cancellation. The theme inventory checks registered color uses. Physical-device touch, VoiceOver, independent language review and formal accessibility conformance remain separate checks.

## Simulator captures

| View                              | Español                                 | English                              |
| --------------------------------- | --------------------------------------- | ------------------------------------ |
| Classic                           | [Ajustes](es-classic.png)               | [Settings](en-classic.png)           |
| Barrio Light                      | [Biblioteca y respaldos](es-barrio.png) | [Library and backups](en-barrio.png) |
| Classic, Accessibility Large      | [Idioma](es-large.png)                  | [Language](en-large.png)             |
| Barrio Light, Accessibility Large | [Respaldos](es-backups-large.png)       | [Help](en-help-large.png)            |

All 1,522 tests in 141 suites passed, including 80 Settings tests. Type checking, lint, formatting and the theme inventory audit passed.
