# ExactBot

An AI assistant for macOS, iOS and the web built with [Expo Exact](https://github.com/expo/exact). ExactBot connects to [Rakazo](https://github.com/elie222/rakazo), an open source, self-hosted [Grok Bot alternative](https://rakazo.com/grok-bot-alternative/).

[Explore ExactBot](https://rakazo.com/exactbot?utm_source=github&utm_medium=referral&utm_campaign=exactbot) · [Run on your Mac](#run-on-your-mac) · [Benchmarks](#benchmarks) · [Compare with BloodBot](https://github.com/rakazobot/bloodbot) · [Source](apps/exact/)

![ExactBot on macOS showing an editable email draft with sample recipients and Send and Discard controls in chat](media/exact-draft.png)

Can one codebase deliver a native Mac and iPhone app alongside a web client? ExactBot shares its screens across all three. The screens use Exact’s Contract language, TypeScript handles data and Exact’s engine is written in Rust.

## What to try

- **Ask a side question.** Send `/btw` followed by your question in a bot chat. The back arrow returns to the main conversation. Reopen the side chat from the original message, even if you left a draft.
- **Move work across a board.** Create a list with a status field, choose **Board** and use a card’s picker to change its status.
- **[Review a cart](docs/screenshots/native/exact-cart.png).** Add products from the chat, remove items, then choose **Check out** to [prepare an editable request](docs/screenshots/native/exact-checkout.png). You decide when to send it.
- **Ask about a product.** Choose [Buy or Book](docs/screenshots/native/exact-shopping.png), or [Notify me](docs/screenshots/native/exact-restock.png) for a restock. ExactBot adds the request below your draft so you can edit it before sending.
- **Organize Mail with labels.** Filter by label, [create or delete labels](docs/screenshots/native/exact-mail-labels.png), and [toggle labels on any conversation](docs/screenshots/native/exact-mail-thread-labels.png).
- **Look up custom voice IDs.** In Voice settings, [check a custom provider voice ID](docs/screenshots/native/exact-voice-lookup.png) before saving it, or link a saved speech server with optional transcription.
- **Review an email in chat.** Check the recipients and revise the draft before deciding whether to send it.

## Run on your Mac

**Alpha.** The interface is in English. Incoming calls need the relevant Space open in the foreground.

Use an Apple silicon Mac with Xcode, Rust, Bun 1.4.2, Docker, Node.js 24 and pnpm. Follow [Exact’s SDK prerequisites](https://github.com/expo/exact/blob/3e58ff7b77ab9af9619ffc8e4177615fccd1adbb/README.md#quick-start). Set up the tested engine revision alongside ExactBot.

```sh
git clone --branch exact2-release https://github.com/expo/exact.git
cd exact
git checkout 3e58ff7b77ab9af9619ffc8e4177615fccd1adbb
bun scripts/exact.mjs setup
export EXACT="$PWD"
cd ..

git clone https://github.com/rakazobot/exactbot.git
cd exactbot
pnpm run setup
pnpm run backend
```

Leave the demo API running. In another terminal inside ExactBot, set the same `EXACT` path and run `pnpm dev` to start the Mac client against the local API.

## Benchmarks

We built two experimental native clients against the same [Rakazo](https://github.com/elie222/rakazo) server to compare against Electron:

- **ExactBot** (this repo) — cross-platform (macOS, iOS and web), written in Expo Exact (Contract UI, TypeScript logic, Rust engine).
- **[BloodBot](https://github.com/rakazobot/bloodbot)** — macOS-only, written in Blood with Metal UI.

In an [early comparison](https://github.com/elie222/rakazo/blob/25172c656447ef1caea8a082f23d6feafd0d88fe/apps/blood-bot/README.md#benchmarks):

| Median | ExactBot | [BloodBot](https://github.com/rakazobot/bloodbot) | Rakazo Electron 0.34.0 |
| --- | ---: | ---: | ---: |
| Platforms | macOS, iOS, web | macOS | macOS, Windows, Linux |
| App size on disk | 105 MiB | **17 MiB** | 635 MiB |
| Idle memory | 227 MiB | **70 MiB** | 306 MiB |
| Memory while switching chats | 249 MiB | **178 MiB** | 675 MiB |
| CPU time for 100 switches | 41.93 s | **0.82 s** | 6.65 s |

These are historical medians from three runs on an Apple M4 Pro with macOS 27.2.1. We measured each client’s process tree while alternating between an empty chat and a 100-message chat. The Exact development build ran extra view inspection and encountered failed billing requests. CPU time includes automation overhead. Features and drivers differed across builds.

Install PostgreSQL 18 with `initdb` and `pg_ctl` on your PATH, set `EXACT_MAC_BIN` to your built development executable and install Rakazo in `/Applications` before running `pnpm benchmark` to compare builds. Include the engine revision and build mode when sharing results.

## Keeping up with Rakazo

The [client](apps/exact/) lives here. [Rakazo](https://github.com/elie222/rakazo) owns the API and shared product definitions. Run `pnpm sync` to refresh the upstream inputs and `pnpm parity` to check coverage. The [BloodBot experiment](https://github.com/rakazobot/bloodbot) explores a Mac client built in Blood.

## Developing against Rakazo

Edit the files in this repository. The commands above copy your changes into an ignored workspace under `.rakazo/<commit>/`. That directory also holds generated files, builds and test reports. Run commands from the client’s internal documentation there. Workspace edits can be overwritten.

- `pnpm run sync` regenerates inputs using the commit in `rakazo.lock`. Set `RAKAZO_SOURCE` to the absolute path of an existing Rakazo clone to fetch locally.
- `pnpm run update` selects the latest Rakazo main. Run `pnpm run setup`, `pnpm parity` and `pnpm run verify` before committing the new pin. The weekly workflow proposes the same change for review when Actions can create pull requests.
- `pnpm run metrics` uses the authenticated GitHub CLI for a snapshot of stars and repository traffic. Links to Rakazo carry the client campaign name for referral analysis.

The benchmark reuses the BloodBot harness pinned in `bloodbot.lock`. The former signed release workflow is archived in `docs/release-exact.yml.example`. It requires a configured signing environment and the Rakazo workspace.
