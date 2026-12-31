# Finora — Native Expense Manager (Expo / React Native)

Privacy-first personal finance & expense manager built with Expo SDK 52, React Native 0.76, and TypeScript (`strict: true`), preserving the Finora emerald-and-white UI with the complete multi-currency, accounts, analytics, budgeting, and tools suite.

## Setup & Run
```bash
npm install
npm run typecheck
npx expo start
```

## Android Release Build (GitHub Actions)
Push a tag `v1.0.0` (with `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD` secrets configured) or run **Android APK Build & Release** via `workflow_dispatch`.
