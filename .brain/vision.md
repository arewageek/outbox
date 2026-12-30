# Product Vision

> **Outbox is a private group chat for your own devices.** One computer runs it,
> other devices join by scanning a QR code, and everything shared disappears
> when it stops.
>
> **Today it shares text, photos, videos and any other file.**
> Requirements are in [PRD.md](../PRD.md); design detail is in
> [blueprint.md](blueprint.md).

## 1. Project Overview

### Problem
I move images, files and text between my own devices every day by
posting them to a WhatsApp or Telegram group chat. That is slow to load, relies
on a third-party service and leaves copies behind that were never meant to be
kept.

### Goal
A lightweight, fast, free and open-source way to jump things between devices on
the same Wi-Fi, as simple to understand as a group chat.

### What makes it worth building
LocalSend, PairDrop and KDE Connect cover parts of this. Outbox aims for this
combination:
- A CLI host on one computer.
- Nothing to install on other devices: the client is a web app.
- One shared live feed, with sending to a single device as an option.
- Nothing kept after the session.

## 2. What It Offers

There is no business model. Outbox is MIT-licensed and free.

### Principles, and why
| Principle | Why |
|---|---|
| One live feed | It works like the group chat it replaces, so there is nothing to learn |
| Web client only | Joining must be as easy as scanning a code |
| Nothing stored long-term | The point is to move things, not to archive them |
| Same Wi-Fi | Fast, free, and data stays on the local network |
| Simple, readable code | Users and contributors should be able to understand it |

### Intended behaviour
- **Host:** the computer running `outbox`. It joins the feed like any other
  device, by opening a link in its browser.
- **Device:** anything that joins through a browser.
- **Feed:** everything a device shares is seen by every device.
- **Session:** starts when the host starts and ends when it stops. Ending it
  erases the feed.
- A device disconnecting (screen lock, app switch) does **not** end anything.
  It reconnects and receives what it missed.
- A device that joins late sees what was already shared with everyone.
- Scanning the code is enough to join. There is no approval step.
- A device can ask to be remembered. It then joins later sessions without
  scanning.

### Status

| Capability | State |
|---|---|
| Join by QR code or link | Built |
| Share text with every device | Built |
| Tap to copy | Built |
| Same link on any Wi-Fi, by computer name | Built |
| Remember a device, so it need not scan again | Built |
| Add a device from any joined device | Built |
| Installers for Windows, Mac and Ubuntu | In progress |
| Reconnect and catch up | Built |
| Share images, several at once | Built |
| Group images sent together, save one or all | Built |
| Videos and other files | Built |
| Send to one device | Planned |
| Device names and who is connected | Planned |
| Drag and drop and paste of files | Built |
| Upload progress and cancel | Built |
| Session-ended notice the moment the host stops | Built |

File sharing has been tested in headless Chromium on Linux, not on a real
phone.

### Out of scope for version 1
- Native apps, and "Share to Outbox" from a phone's share menu
- Use across different networks, or a relay server
- Accounts, cloud storage, or history between sessions
- Direct device-to-device transfer that skips the host
- Notifications, or receiving while the page is in the background

### Accepted trade-off
Traffic is plain HTTP. Anyone able to sniff the network can read it, including
the session key. HTTPS with a self-made certificate would show warnings on every
device. Use Outbox only on networks you trust.

## 3. Goals & Roadmap

- **Done:** project setup, join by QR code, text and file
  sharing, with upload progress and cancel.
- **Next:** test file sharing on real phones. This is my main daily
  use.
- **Then, to complete version 1:** device names, who is connected, sending to
  one device.
- **Later ideas:** Tailscale for use away from home, encrypted connections,
  approving new devices, a native app or share-menu support.

### Version 1 is done when
- A phone can join within 30 seconds of running `outbox`.
- A photo appears on another device within a few seconds.
- A 1 GB video transfers without the host running out of memory.
- No shared files remain on the host after Ctrl+C.
- A new user can share something without reading instructions.

## 4. Target Audience

- **Primary:** me, sharing between my own devices daily.
- **Secondary:** anyone with the same need who can run a CLI on one computer.
- **Contributors:** people and AI agents improving the open-source code.

### Open questions
- Which phones will be tested? Assumed: a Linux host with Android and iPhone.
