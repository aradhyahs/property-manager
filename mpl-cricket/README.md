# MPL Cricket

Mobile scoring app for the **Manavi Premier League**: ball-by-ball live scoring,
full scorecards, points table with net run rate, and player leaderboards.
Built with React Native + Expo, so it runs on Android and iOS.

## Features

- **Teams & squads**: add franchises (name, short code, colour), players with roles, captain.
- **Matches**: schedule fixtures or start immediately; pick the playing XI and record the toss.
- **Live scoring**: 0/1/2/3/4/5/6, wides, no-balls, byes, leg-byes, all dismissal types
  (bowled, caught, lbw, run out with runs completed, stumped, hit wicket), undo, swap strike,
  change bowler, end innings. Strike rotation, over changes and the "no consecutive overs"
  rule are handled automatically. The innings ends on overs/all-out/target reached.
- **Scorecards**: batting and bowling figures, extras, fall of wickets, result and Player of the Match.
- **Points table**: W 2 pts, tie/no-result 1 pt, NRR (all-out = full quota of overs), recent form.
- **Leaderboards**: most runs (Orange Cap), wickets (Purple Cap), sixes, fielding.
- **Player profiles**: career batting, bowling and fielding stats.
- **Share**: send a match summary to WhatsApp; send/import a full league backup to hand
  scoring over to another phone.

Data is stored on the phone (AsyncStorage). There is no server yet.

## Run it on your phone

1. Install **Expo Go** from the Play Store / App Store.
2. On a computer with Node 22+:

   ```bash
   cd mpl-cricket
   npm install
   npx expo start
   ```

3. Scan the QR code with Expo Go (Android) or the Camera app (iOS).

## Build an installable APK

```bash
npx eas-cli@latest build -p android --profile preview
```

(First run asks you to log in to a free Expo account and creates `eas.json`.
Choose the APK build type for a file you can share directly.)

## Development

```bash
npm test          # scoring engine tests
npm run typecheck
```

Code layout: `src/scoring.ts` (pure cricket rules + stats), `src/store.tsx` (persistence),
`src/screens/*` (UI), `App.tsx` (tabs + navigation).
