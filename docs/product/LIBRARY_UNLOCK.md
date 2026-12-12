# Free core and one-time library unlock

Owner confirmed direct Apple billing and distribution approvals on December 12, 2026. Intended US price: **$19.99**, purchased once. The app displays the localized price supplied by the store and offers no subscription or auto-renewing trial.

## Included value

Ten starter collections remain free: greetings, food/drink, transport, travel, medical/emergency phrases, numbers, essential phrases, conversation, restaurant phrases and accommodation phrases. The actual release library follows editorial acceptance; development counts are not reviewed-content claims.

Reviews, quizzes, pronunciation for accessible cards, custom cards/decks, favorites, progress, backups and learning preferences remain free. There are no ads, mistake limits, mandatory accounts or launch paywalls. Additional bundled collections are covered by the one-time unlock, with corrections to those collections included. Future separately sold courses and hosted services are outside this purchase.

Study and Settings link to the library screen. Each additional collection with an eligible phrase offers a text sample before purchase. The preview excludes flagged, pending-native, vulgar and flirty entries. All 20 Llanero cards await review, so that row currently carries a pending notice. Resolve this before selling the library. The screen lists exact included collections, explains the scope, displays the store price only when a valid product is loaded, and offers restore and refresh. Cancellation, pending approval/payment, failure and no purchase found have separate messages. Learning remains available while billing is slow/unconfigured/offline.

Existing installations are granted their existing bundled library through a journaled first-upgrade migration before content seeding. This courtesy access is local to the installation, not a store purchase; it can be lost after uninstall/device change. It is disclosed in the app and excluded from progress backups. Restoring a backup on an initialized free install does not create a paid entitlement. OS-level full-device backups may preserve local application state; cross-device restoration of the courtesy grant is not promised.

## Account configuration needed

The local Expo module in `modules/library-store` uses StoreKit 2 on iOS. The module retrieves only the existing non-consumable, verifies signed transactions and watches for entitlement changes. No third-party purchase service or client key is required. The checkout requires a native build.

1. In App Store Connect for `com.mikepitts.colombianspanish`, create **non-consumable** product `com.mikepitts.colombianspanish.library.v1`, display name **Full Colombian Library**, US base price **$19.99** and localized metadata/screenshot. Complete existing paid-app agreements, tax/banking requirements and intended storefront availability through the account holder. Do not submit until content and billing QA are accepted.
2. Rebuild the app so Expo autolinks LibraryStore. An over-the-air update cannot install the Swift module. Expo Go, older binaries without this module, web and Android have no checkout. Free learning and existing installation grants remain available.
3. Check that the signed build shows the store's localized price. The native module checks the product type, ID and current displayed price again before opening checkout. Only a verified non-consumable unlocks the library.
4. Use Restore purchases to call `AppStore.sync()` explicitly. Normal startup and foreground refresh use `Transaction.currentEntitlements`. The app also observes `Transaction.updates` for revocation and delayed approval.
5. Reconcile the public privacy page and store disclosures with the signed candidate before selling.

## Required purchase acceptance

Use an exact named native candidate and real sandbox/store accounts; automated tests and simulator screens are not evidence of real store transactions.

- Fresh install: starter collections, quizzes, custom cards, backup and daily plan work without purchasing or waiting for the store.
- Successful purchase: exact localized amount, non-consumable product, verified ownership and all promised collections appear. Restart and airplane-mode cold launch preserve StoreKit access. No account login solely to study.
- Cancel/decline: no grant/charge claim; learning continues. Pending approval/payment: no grant until StoreKit confirms; foreground refresh/restore resolves later approval without purchasing twice.
- Restore: reinstall or another device on the same store account, empty product response, account with no purchases and network failure. No manual paid flag or progress import grants purchase access.
- Refund/revocation: a refreshed Apple entitlement check removes additional bundled learning access while raw progress/custom cards/backups survive. Re-purchase/restore reopens existing progress. Device-local early-access grants remain a separate courtesy entitlement.
- Repeated taps, background/foreground, interrupted checkout and delayed read after checkout do not initiate parallel checkouts or overwrite a newer entitlement with an older response.
- Both languages, large text, screen reader, small phone and tablet: price, dismiss/continue, sample and restore remain reachable.
- Verify editorial acceptance, recording rights, generated-audio wording and signed-device behavior separately. Do not advertise unaccepted drafts as reviewed/native-speaker recordings.

## Technical references

- [Current entitlements](https://developer.apple.com/documentation/storekit/transaction/currententitlements)
- [Transaction updates](https://developer.apple.com/documentation/storekit/transaction/updates)
- [Restoring purchases](<https://developer.apple.com/documentation/storekit/appstore/sync()>)
- [Apple in-app purchases](https://developer.apple.com/in-app-purchase/)

StoreKit is the purchase authority. Billing errors preserve last confirmed in-memory access. A verified absence removes purchased access while preserving learning data. The separate installation grant remains local.
