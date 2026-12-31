# 🇨🇴 Colombian Spanish SRS

Practice Spanish for everyday situations in Colombia. The free library includes 331 cards in 10 collections, six situations and three conversations. A one-time purchase adds 1,081 cards in 38 more collections, nine situations and one conversation.

[![Cards](https://img.shields.io/badge/Cards-1,412-blue)](./src/data/decks)
[![Decks](https://img.shields.io/badge/Decks-48-green)](./src/data/decks)

## 📱 Screenshots

[See the 1.0.2 changes and simulator checks](docs/product/2026-12-31-practice.md) or [read the previous product assessment](docs/product/2026-12-12-shipping.md).

## ✨ Features

- **Real-life practice** with 15 short choice rounds and four conversations with generated audio across the full library. Listen slowly, type a reply and recover from misunderstandings. See [Boyacá and listening review](docs/editorial/BOYACA.md).
- **Bilingual search** prioritizes exact words and meanings and accepts omitted vowel accents. Listen or save directly from the results.
- **Saved phrases** let you practice all your favorites or a filtered selection. Retry a tricky phrase without changing its next review date.
- **1,412 flashcards** across 48 themed decks
- **Spaced repetition** with bounded daily review and resumable queues
- **Bundled generated pronunciation** with saved speed, optional playback after revealing an answer and device speech as a fallback for ordinary cards
- **Local learning and backups** with bundled card content, audio and portable progress
- **Daily goals** — track your progress
- **Custom cards** — add your own phrases

## 📚 Content Includes

### Colombian Slang & Expressions

- Jerga Colombiana (general slang)
- Paisa slang (Medellín-specific)
- Rolo slang (Bogotá-specific)
- Costeño slang (Caribbean coast)
- Valluno/Caleño slang (Cali-specific)
- Boyacá expressions and local life (20 cards, three rounds and one listening conversation)
- Llanero slang (Eastern Plains)
- Piropos & compliments
- Colombian expressions & sayings
- Dating & relationship phrases

### Practical Categories

- Food & drinks (including Colombian specialties)
- Travel & emergency phrases
- Business & professional Spanish
- Culture & festivals

### Core Vocabulary

- Daily life, family, emotions
- Shopping, transport, health
- Numbers, dates, weather
- School, work, technology

## 🚀 Getting Started

### Prerequisites

- Node.js 20.19.4+ (the installed React Native requirement)
- npm or yarn
- iOS Simulator (Mac) or Android Emulator

### Installation

```bash
# Clone the repo
git clone https://github.com/mikepitts25/Colombian-Spanish.git
cd Colombian-Spanish

# Install dependencies
npm ci

# Start the development server
npm start
```

### Running on Device

```bash
# iOS
npm run ios

# Android
npm run android
```

## Release readiness

The [editorial ledger](docs/editorial/review-ledger.json) covers all 1,412 bundled cards. Run `npm run release:preflight` against the exact release source to confirm current acceptance and verify the catalogue. The production app uses generated audio and checks typed replies against authored examples. It does not assess pronunciation or fluency. Draft missions and recording tools stay out of public releases.

See [MASTER_PLAN.md](MASTER_PLAN.md) for the roadmap, [COMPETITIVE_ANALYSIS.md](COMPETITIVE_ANALYSIS.md) for dated positioning, and [APP_STORE_CHECKLIST.md](APP_STORE_CHECKLIST.md) for candidate gates. [PRIVACY_POLICY.md](PRIVACY_POLICY.md) links to the data inventory and describes external services.

## 📦 Building for Production

The production content gate blocks any bundled card missing current text acceptance. Check signing, store configuration, device behavior and purchase restoration separately.

```bash
# Install EAS CLI
npm install -g eas-cli

# Build for iOS
eas build --platform ios

# Build for Android
eas build --platform android
```

## 🗂️ Project Structure

```
src/
├── components/       # Reusable UI components
├── context/         # React context providers
├── data/decks/      # Flashcard content (48 decks, 1,412 cards)
├── hooks/           # Custom React hooks
├── navigation/      # Navigation configuration
├── screens/         # App screens
├── storage/         # Local storage utilities
├── styles/          # Theme and styling
├── types/           # TypeScript types
└── utils/           # Helper functions (SRS algorithm)
```

## 🧠 SRS Algorithm

The scheduler uses a modified **SM-2** spaced repetition algorithm.

- Learner self-ratings determine the review schedule
- Intervals increase with successful reviews
- Difficult cards appear more frequently
- Daily goals count reviewed cards

## 🛣️ Current capability summary

[MASTER_PLAN.md](MASTER_PLAN.md) is the authoritative roadmap.

- [x] 1,000+ flashcards
- [x] SRS algorithm
- [x] Bundled generated pronunciation and optional device-speech fallback
- [ ] Native speaker audio
- [ ] Cloud sync
- [x] Four short conversations with generated audio and typed replies
- [x] Practice rounds for saved phrases
- [x] Recognition quiz with distinct observations
- [ ] Achievement system

## 🤝 Contributing

Contributions welcome! Areas where help is needed:

- Additional Colombian slang and expressions
- Audio recordings by native speakers
- UI/UX improvements
- Bug fixes and testing

## 📄 License

No LICENSE file is currently checked in. The owner must confirm intended code licensing and the separate rights for content, images and audio before distribution.

## 🙏 Acknowledgments

- Built with [Expo](https://expo.dev)
- SRS algorithm based on [SM-2](https://www.supermemo.com/en/archives1990-2015/english/ol/sm2)
- Inspired by Anki, Duolingo, and the need for Colombian-specific content

---

Made with ❤️ for Colombia
