# Outbox: Product Requirements (v1)

Status: draft for review

## Problem

Moving images, files and text between my own devices currently means posting them to a WhatsApp or Telegram group chat. It is slow to load, needs a third-party service, and leaves copies behind that I never wanted to keep.

## Goal

A lightweight, free, open-source way to jump things between devices on the same Wi-Fi, as simple as a group chat.

## Users

First, me, sharing images between devices every day. Then anyone with the same problem who can install a CLI on one computer.

## Core idea

One live feed. Anything a device drops in is seen by every connected device. The feed lasts as long as the host runs.

- **Host:** the computer running `outbox`. It is also a device in the feed.
- **Device:** anything that joins through a web browser.

## Core flow

1. Run `outbox` on the computer. It prints a QR code and a link, and the computer can open the same feed in its browser.
2. Scan the QR code with another device. It joins with no install and no account.
3. Paste, type or pick files. They appear on the other devices.
4. Copy text, preview media, or save files.
5. Stop `outbox`. Everything shared is deleted.

## Version 1 requirements

### Host (CLI)

- Start with one command and stop with Ctrl+C.
- Show a QR code and link in the terminal.
- Serve the web app itself, with no internet connection needed.
- Keep shared files in a session folder inside the user's cache folder, on disk rather than in memory, and delete it on exit. Also clear leftovers from a crashed run on the next start.
- Stream large files without loading them fully into memory.

### Web app

- Share text, links, images, videos and any other file.
- Pick several files at once. Drag and drop and paste on computers.
- Show upload progress and allow cancelling.
- Tap to copy text.
- Preview images and videos, and save any file.
- Send to everyone by default, or to one chosen device.
- Name each device automatically, with the option to rename it.
- Show who is connected.
- Work well on a phone screen.

### Connection behaviour

- Any number of devices can join.
- A device that drops (screen lock, app switch) reconnects by itself and sees the feed again, including what it missed.
- A device that joins late sees what was shared with everyone.
- If the host stops, devices show that the session has ended.

## Out of scope for v1

- Native mobile or desktop apps, and "Share to Outbox" from a phone's share menu
- Use across different networks, or a relay server
- Accounts, cloud storage, or history between sessions
- Direct device-to-device transfer that skips the host
- Notifications or receiving while the page is in the background

## Security and limits

- The QR code carries a random secret, new on each run. A device joins with it, or because it was remembered.
- A device is remembered only if someone taps "Remember" on it. It then joins later sessions without scanning, until it is unused for 30 days, it is told to forget itself, or `outbox forget` is run on the host.
- Scanning is enough to join; there is no approval step.
- **Traffic is not encrypted (plain HTTP).** Someone able to sniff the network could read what is shared, including the secret. Use it only on networks you trust.
- Files sent to one device are hidden from the other devices' feeds. They still pass through the host.
- Guest or public Wi-Fi often blocks devices from seeing each other.
- A firewall on the host may need to allow the port.
- Copying images to the clipboard is limited in browsers over plain HTTP. Long-press or save is the fallback.
- File size is limited by the host's free disk space and the receiving device.

## What "done" looks like

- From running `outbox` to a phone joined takes under 30 seconds.
- A photo appears on another device within a few seconds on a normal home network.
- A 1 GB video transfers without the host running out of memory.
- After Ctrl+C, no shared files remain in the host's session folder.
- A new user can share something without reading any instructions.

## Later ideas

- Tailscale for use away from home
- Encrypted connections
- Approve new devices on the host
- Native app or share-menu support

## Tech stack

- Host: Go
- Web app: React, TypeScript and Vite, embedded in the host program
- License: MIT

## Open questions

- Which phones and computers will be tested? Assumed for now: a Linux host, with Android and iPhone browsers.
- How users install the CLI: to be decided.
