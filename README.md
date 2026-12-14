# StepTwin 👟

**Meet your twin — a living version of you that changes with every step.**

StepTwin is an iOS and Android app (React Native + Expo) for hitting a daily step goal. When you sign up you take a full-length photo, and it becomes your *twin*. If you fall behind your step goal during the day, your twin starts to puff up. Hit the goal and it holds steady.

![Today screen](screenshots/home.png)

## Features

### Core
- **Sign-up:** name, username, age, height, weight, daily step goal and a full-length photo (camera or library).
- **Your twin on the Today screen:** your photo is cut into thin strips, and each strip is stretched sideways (most around the belly and hips, least at the head and feet), so you look wider in a natural way.
  - The twin **keeps its size from day to day**: it does not reset each morning.
  - Missing a day's goal makes it bigger, in proportion to how much you missed.
  - Hitting your goal stops it growing and slims it a little.
  - You can **change your photo** at any time (Settings → Your twin). You choose whether the new photo starts fresh or keeps your current twin size.
  - You can also choose "Looks tired" instead of "Puffs up", and set the effect strength (Subtle / Medium / Full).
- **Live step ring:** steps, distance, calories, active minutes.
- **Smart alerts:** "steps left" reminders through the day (10am–9pm), updated with your latest count. There are also milestone alerts at 50%, 75% and 100%, plus quiet hours.
- **Streaks:** with one free **streak freeze** per week that covers a missed day.
- **History:** week and month charts, averages, best day, lifetime steps and distance, this week vs last week.
- **Twin timelapse:** play back how your twin changed, day by day.

### Social (simulated friends for now)
- Add friends by **username** or **QR code** (show your code, or scan a friend's).
- **Friend profiles:** their twin (a drawn silhouette), steps, streak and 7-day chart.
- **Leaderboards:** today, or this week (resets each Monday).
- **Challenges:** Daily Duel, Weekend Warrior, Week Showdown, Race to 50k and Century Race, 1-on-1 or as a group.
- **Cheers:** send a quick "Let's go! 🔥" to friends. Friends cheer you too (see the inbox).
- **Privacy controls:** choose who sees your photo and your steps.

### Motivation
- **15 badges:** First Win, Ten Thousand, Marathoner, Hat Trick, Week Strong, Unstoppable, 100K Club, Millionaire, Early Bird, Quest Hunter, Social Walker, Cheerleader, Champion, Explorer, Hydrated.
- **Virtual journeys:** Central Park, London → Brighton, the Camino de Santiago, the Great Wall, the length of Italy. Each has stops along the way.
- **Adaptive goal:** after a week of data, StepTwin suggests raising or lowering your goal.
- **Daily mini-quests:** three each day. Two complete automatically; you tick off the third yourself.

### Health
- **BMI:** with a colour scale.
- **Calories and distance:** estimated from your height and weight.
- **Water tracker:** with reminders.
- **Weekly summary report:** includes a before/after of your twin. A notification goes out every Monday morning, once the Monday–Sunday week is complete.

## Run it on your phone

You need [Node.js](https://nodejs.org) 20 or newer on a computer, and the **Expo Go** app on your phone (App Store / Play Store).

```bash
cd steptwin
npm install
npx expo start
```

Scan the QR code with your phone's camera (iPhone) or with Expo Go (Android). The app opens on your phone and reloads as you edit the code.

> Expo Go has to support **Expo SDK 58**, which this project uses. If Expo Go says the project is incompatible, update Expo Go, or make a development build (below).

### Try it without walking
- **Settings → Try it out → Demo mode** shows `+500 / +1,000 / +2,500` buttons on the Today screen.
- **"Fill last 5 weeks with sample data"** fills charts, streaks, badges and the timelapse with made-up history.

### Preview in a browser
```bash
npx expo start --web
```
The browser has no step sensor, camera scanner or notifications. You add steps by hand, but every screen works.

## Make a real installable app

Some parts need a *development build* rather than Expo Go: background refresh of the reminders, and the native permission texts in `app.json`. Build one in the cloud with EAS (no Xcode or Android Studio needed):

```bash
npx eas-cli@latest build --profile development --platform android   # or ios
```

When you're ready for the stores: `npx eas-cli@latest build --platform all`, then `npx eas-cli@latest submit`.

## How step counting works
- **iPhone:** reads the step history the iPhone keeps itself (Core Motion), so steps taken while the app is closed count too. The last 7 days are back-filled on first launch.
- **Android:** counts steps from the phone's step sensor while StepTwin is running. Steps taken while the app is fully closed are not picked up yet. Moving to Health Connect (Android's health data store) would fix this, and is a natural next step.

## Project layout

```
src/
  app/                 screens (Expo Router — each file is a screen)
    (tabs)/            Today, Progress, Friends, Rewards, Health
    onboarding.tsx     sign-up flow with the photo
    settings.tsx       profile, twin, alerts, water, privacy, demo tools
    friend/[id].tsx, challenge/new.tsx, challenge/[id].tsx,
    timelapse.tsx, journeys.tsx, weekly-report.tsx, inbox.tsx, add-friend.tsx
  components/
    Twin.tsx           the photo "twin" effect
    Silhouette.tsx     drawn twin for friends
    Ring.tsx, BarChart.tsx, QuestList.tsx, ui.tsx, theme.ts
  lib/
    store.tsx          app state, step sensor, saving, alerts
    progress.ts        twin size, streaks, adaptive goal
    friends.ts         simulated friends, leaderboards, challenges
    badges.ts, quests.ts, journeys.ts, health.ts
    notify.ts          local notifications
    background.ts      background refresh task
```

All data stays on the phone (AsyncStorage, plus the photo in the app's documents folder).

## Next steps for real friends
Friends are simulated (`src/lib/friends.ts`). To make them real, add a backend (for example Firebase or Supabase) for accounts, friend requests, shared step totals and photos. Then replace `friendSteps()` and `addFriend()` with calls to that backend.

## Note on the twin effect
The "puffing up" effect is meant to motivate, not to shame. That's why it can be switched to "Looks tired" or made subtler in Settings, and why reaching your goal always slims your twin back down over time.
