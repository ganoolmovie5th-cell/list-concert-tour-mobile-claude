# ConcertID Mobile

Aplikasi mobile jadwal konser internasional di Indonesia 2025-2027. Versi mobile dari ConcertID web, dengan sync data Supabase real-time.

**Tech Stack:** React Native · Expo SDK 58 · TypeScript · React Navigation · Supabase · AsyncStorage

**Web:** [list-concert-tour.web.id](https://www.list-concert-tour.web.id)

## Features

- 86 konser (disalin dari repo web)
- Status Confirmed / Rumor / Dibatalkan / Past dengan image dari web
- Home: carousel, stats, search (debounced), filter genre/status, sort
- Detail: countdown, info lengkap, Google Maps, Google Calendar, Spotify
- Going / Interested (sync Supabase)
- Review & Rating (sync Supabase)
- Diskusi / komentar (sync Supabase)
- Forum Jual Beli Tiket (sync Supabase)
- Cari Teman Nonton + In-App Chat (sync Supabase)
- Foto Fans (upload Supabase Storage)
- Concert Passport (badge achievements)
- Live Setlist Update (crowdsource lagu saat konser)
- Concert Check-in (GPS radius 1km, hari-H)
- Spotify OAuth + Playback (Premium only)
- Push Notifications (reminder H-30/H-7/H-1)
- Karaoke Mode (lirik 10 artis, highlight aktif)
- Story Card (share ke IG/WA/Telegram)
- Banner offline saat tidak ada koneksi (expo-network)
- Kalender grid per bulan
- Wishlist (AsyncStorage)
- Dark/Light mode + bilingual (ID/EN)
- Newsletter subscribe (Mailchimp via web proxy)

## Getting Started

```bash
npm install
npx expo start
```

Scan QR dengan Expo Go (SDK 58, lihat bagian Expo Go, Build & EAS Update).

## Project Structure

```
src/
  components/       → ConcertCard, FilterBar, SearchBar, ShareSheet, Toast, dll
  constants/        → colors.ts, strings.ts (ID + EN)
  context/          → AppContext (theme, language, wishlist, vote counts)
  data/             → concerts.ts (+ socials, images, setlists, spotify), lyrics.ts, seatMaps.ts, venueCoordinates.ts
  hooks/            → useSocialFeatures, useDiscussion, useReviews,
                      useTicketMarket, useGroupBuying, useFanPhotos,
                      useInAppChat, useConcertCheckin, useLiveSetlist, dll
  lib/              → supabase.ts (DB, Storage, getDeviceUID)
  navigation/       → AppNavigator.tsx
  screens/          → Home, Detail, Calendar, Wishlist, Newsletter, More,
                      Karaoke, Passport
  services/         → SpotifyService.ts
  types/            → index.ts
  utils/            → helpers.ts
```

## Expo Go, Build & EAS Update
- **Expo Go:** iPhone hanya mendukung SDK terbaru (saat ini 58). Buka lewat QR dari `npx expo start`, atau lewat entri `concert-id` di tab Projects.
- **APK Android:**
  ```bash
  eas build --platform android --profile preview
  ```
  Jawab `n` saat ditanya menjalankan di emulator. Hasilnya diambil dari halaman build di expo.dev (link berlaku 29 hari).
- **Update tanpa build ulang:**
  ```bash
  eas update --branch preview --message "pesan" --environment preview
  ```
  `runtimeVersion` memakai kebijakan `appVersion` (saat ini 1.2.0), jadi APK 1.1.0 tidak menerima update dari versi ini.
- **Data konser** ada di `src/data/concerts.ts`, disalin dari `app.js` repo web. Setelah web diperbarui: `npm run sync`, `npx tsc --noEmit`, lalu `eas update`. Skrip ada di `scripts/sync-from-web.js` dan hanya menimpa `CONCERTS` dan `ARTIST_IMAGES`.

## License

MIT

## QA

```bash
npm test
./node_modules/.bin/tsc --noEmit
```

Tes helpers (`src/utils/helpers.test.ts`). `isPast` memakai `Date.now()` setiap panggilan. `npm test` memakai `TZ=Asia/Jakarta`.
