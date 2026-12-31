# Store and release preparation

## iOS update on December 31, 2026

The [1.0.2 product review](docs/product/2026-12-31-practice.md) covers build 1.0.19. Version 1.0.1 was available on the App Store when this update was prepared. Use the signed package and App Store Connect to check build identity, eligibility and release status.

The app manages its own translations. Check that the signed app’s `CFBundleLocalizations` lists both `en` and `es`, as described in [Apple’s language guidance](https://developer.apple.com/library/archive/qa/qa1828/_index.html). Verify the displayed languages after publication separately from the English and Spanish store descriptions.

The approved text catalogue has 1,412 cards in 48 collections. The free library contains 331 cards, six situations and three conversations. The existing one-time unlock adds 1,081 cards, nine situations and one conversation. All four conversations use generated audio. Check the current catalogue with the [engineering checks](#reproducible-engineering-checks) and compare the [screenshot set](docs/release/store-assets/2026-12-31/README.md) to each localized listing. Keep physical-device, real purchase and listening checks separate.

## October 2026 planning record

The B14.1 draft below records the earlier scope and open questions as of October 16. Its counts, working copy and beta status predate the public release. See [MASTER_PLAN.md](MASTER_PLAN.md) for the original work plan.

### Candidate facts and catalogue gate

- Repository configuration currently names Colombian Spanish, version 1.0.0, with iOS bundle ID / Android package `com.mikepitts.colombianspanish`. EAS uses remote app versions and production auto-increment; read the actual built candidate's identifiers/build number before submission. The in-app Settings version string is not evidence of the binary version.
- iPad is enabled and the native interface style is automatic; current app settings include appearance choices. Final candidate/theme/tablet acceptance remains separate from configuration.
- Development inventory: **47 decks / 1,392 cards / 1,392 bundled generated audio mappings**. The actual release count must come from the accepted release export. All current cards await current editorial acceptance; production content preflight intentionally blocks the empty accepted catalogue.
- Text mission and three-clip listening practice are development-only editorial previews. They must not appear in released-feature marketing until deliberately accepted and included in a candidate.
- One-time library purchase/restore code is integrated with Apple StoreKit 2; [account setup and device billing acceptance](docs/product/LIBRARY_UNLOCK.md) are still required before advertising or selling it. Hosted conversation service, sync accounts and accepted human dialogue recordings remain absent.

### Copy for candidate review

Working name: **Colombian Spanish**. Working subtitle: **Practice words and phrases**. Both need product selection and current store field validation before entry.

Candidate description draft, subject to accepted-content and device verification:

> Practice Spanish words and phrases for everyday situations in Colombia. Review cards at a manageable pace, save your own phrases, and back up your local learning progress.
>
> Use scheduled flashcard review, recognition quizzes, favorites and custom cards. Adjust pronunciation speed and choose whether revealing an answer plays its Spanish pronunciation.
>
> Bundled pronunciation is generated audio. Device speech may be used as a fallback for ordinary cards and can depend on installed voices. The app does not certify an accent, offer pronunciation scores or guarantee fluency.

Use this only if the final candidate contains the described features and accepted material. Add a factual release card/deck count only after exporting that library. Add an offline claim only after airplane-mode cold launch, all promised bundled assets and actual candidate/device acceptance. Do not include generated listening previews in public copy by implication.

Remove the historical “only app,” “clearest accent,” “master expressions,” “speak like a true Colombian,” “authentic recordings,” universal no-network/no-tracking and unsupported learning-effect claims. [Current competition and positioning](COMPETITIVE_ANALYSIS.md) documents the evidence and product hypothesis.

### Release gates

The owner authorized bounded iOS TestFlight preparation on October20. Use [the active TestFlight handoff](docs/release/TESTFLIGHT.md) for beta order, engineering/access evidence and candidate gates. This does not mark the public-launch checklist complete.

- [ ] **AI + language editor:** accept exact card/mission/audio versions; generate the selected release library and run content preflight. Region/register assertions, slang suitability and human recording rights require real evidence.
- [ ] **AI + owner:** verify final name, subtitle, descriptions, keywords, support contact and privacy/support URLs against actual behavior; keep gated/planned functionality out of screenshots and text.
- [ ] **AI + owner:** complete current age/content-rating questionnaires from the actual accepted catalogue, including slang, vulgar/flirty material and any later recording/service features. No default 4+ rating is assigned here.
- [ ] **AI + owner:** reconcile [privacy policy](PRIVACY_POLICY.md) and [data inventory](docs/privacy/DATA_INVENTORY.md) with the signed build's diagnostics/update behavior and account/service configuration. Fill accurate platform disclosures; file/clipboard export can transmit data outside the app.
- [ ] **AI + simulator:** capture actual candidate screens in both interface languages, supported layouts, long/large text and accessibility states. Choose required formats from current store submission guidance when preparing B14.5; do not reuse the old obsolete phone-size list or resize one layout as evidence of another device.
- [ ] **AI + device access:** build and test the named signed candidate on promised iOS/Android support boundaries and enabled iPads. Cover backups/restore/reinstall/upgrade, offline cold launch, interruptions, audio routes, permissions/reminders, accessibility, performance and crash behavior. Expo Go and JavaScript bundles are supplementary evidence.
- [ ] **Owner + AI:** confirm code licensing and content/asset/audio rights; the repository currently has no checked-in LICENSE file.
- [ ] **Owner + AI:** resolve developer identity, distribution/signing access, agreements, required account data and production settings. AI can prepare builds and metadata; owner actions and publication remain explicit.
- [ ] **Owner + AI, conditional:** select whether charging is justified, then implement/configure entitlements and restore purchases. Test purchase/cancellation/refund/offline/reinstall in the appropriate sandbox and on hardware before advertising paid access. Owner selected Apple billing for the US$19.99 one-time library purchase; code is integrated, while configured products and real transaction/device acceptance remain open.
- [ ] **Owner:** approve the concrete candidate and submitted listing. Store submission/publication is not authorized by a development merge.

## Reproducible engineering checks

```bash
npm ci
npm run typecheck
npm run lint
npm run format:check
npm test -- --runInBand
npm run validate:data
npm run content:validate-reviews
npm run content:review
git diff --exit-code docs/editorial/content-review.json
npm run release:preflight
```

The final command checks that editorial approval covers the exact bundled card text. Record the OS, build, results and remaining device or account checks for each candidate.
