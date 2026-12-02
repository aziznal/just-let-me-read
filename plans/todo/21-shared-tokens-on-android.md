# Shared tokens on Android

## Why

The token values for colors, sizes and spacing live in `shared/`, and the web app uses them. The Expo app still uses raw values in its styles. Pointing the Expo app at the shared tokens keeps both apps from drifting apart. Moved from card 05 item W2.

The work waits for a screen polished on the web to carry over to Android (card 05 decision WD2).

## Checklist

- [ ] K1. Point the Expo app's styles at the shared token file. No visible change on mobile.
