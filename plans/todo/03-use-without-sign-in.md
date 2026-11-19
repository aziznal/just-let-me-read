# Use without signing in

## Why

The owner sees no reason to make anyone sign in before reading. Signed out, the app keeps everything on the device. Signing in is how a device starts syncing.

Today `Stack.Protected` in `src/app/_layout.tsx` sends a signed-out reader to the sign-in screen, so nothing works signed out.

Next card after card 03 finishes (the owner's call, 2026-11-18).

## Checklist

- [ ] Open the library and the reader signed out. Sign-in becomes an action in the library, not a gate.
- [ ] Signed out, save reading only locally. Today `server_tracking` rows need a `user_id`, so sessions read signed out are not recorded for a later send.
- [ ] On first sign-in, sync the device up: upload its books (6.5) and send what it read while signed out.
- [ ] Merge with what the account already holds. The account may already have books and sessions from other devices. The device's signed-out reading must merge with them without moving anyone's spot backwards.

## Open questions

| Id | Question |
|----|----------|
| Q3b.1 | Are sessions read signed out kept and sent on sign-in, or only the latest spot per book? |
| Q3b.2 | When the account and the device both have a spot in the same book, does "newest wins" (PROJECT.md D16) settle the merge, or does the owner pick? |
| Q3b.3 | After a sign-out, does the device keep the account's books and spots, or go back to its signed-out data? |
