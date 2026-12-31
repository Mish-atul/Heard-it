# Heard It!

**You've told that story before. Gill the trout knows who heard it, and how much the fish has grown.**

Gill is a plastic trout in an ugly sweater. He hangs on the wall, listens to the family's stories, and **interrupts** when he knows the one you're telling. Then he guesses how big the fish is going to be this time.

**[Meet Gill](https://heard-it-cau4n.sprites.app)**. No sign-up. Press the big yellow button.

![Gill, a plastic trout in a Christmas sweater, screwed to a wooden plaque on a knitted wall](docs/gill.png)

Built for Fly.io Hack-mas 2026.

> August: "maybe 2 kg." November: "easily 6 kg." December: "Eleven kilos, I swear on this sweater."

## Try it in one minute

1. **Let Uncle Bala tell the fish story.** Gill stops him mid-sentence, guesses the next number, and shows every earlier telling.
2. **Now let Cousin Dev steal it.** Same story, different hero. Gill knows whose it is.
3. **Make him try it in Hindi.** Pinecone matches the meaning, so changing the language doesn't help.
4. **Your turn.** Tell him something, then tell it again in completely different words.

## What he does

- **Interrupts.** While you type or talk, he checks whether he knows the story, and speaks up only when he can prove it.
- **Speaks more than English.** Tell the story in Hindi, Kannada, Spanish or Hinglish. He heard it in English, and he still knows it.
- **Forecasts.** He works out how fast your story grows and predicts the next exaggeration.
- **Catches thieves.** If somebody else told it first, he says so.
- **Saves dinner.** Tell him who's coming, and he finds a story they haven't heard.
- **Works nights.** Once a day his Sprite wakes itself, and he writes a note about who is next to dinner and which story to keep off the table.

## How it works

1. **Pinecone** compares the telling with every story Gill knows, by meaning. The "fish finder" on the page shows its real scores. There is a second fishing story in there on purpose, and it must not match.
2. **Gemini** reads the closest few. To accuse anyone, it must quote at least two details from both tellings.
3. **Plain code** checks those quotes are really there, does all the counting, and makes the forecast. The model never does the maths.
4. Not convinced? Press "No, that's a different story". You're always right.

## Does it work?

`npm run check` gives the real models 20 pairs of stories: 10 the same event in new words, 10 only similar.

| | Right, out of 20 |
|---|---|
| Plain word matching, with the best cut-off we could find for these pairs | 13 |
| Gill | 20 |

Run on 31 December 2026 with `gemini-3.5-flash-lite` and Pinecone `llama-text-embed-v2`:

```text
20 of 20 right. 0 wrong accusations. 0 missed.
Stolen stories: 4 of 4 right.
Plain word matching, best cut-off: 13 of 20 right.
```

Eight more pairs are first told in English, then retold in Hindi, Spanish, French, German or Hinglish:

```text
Other languages: 8 of 8 right. 0 wrong accusations. 0 missed.
```

The word-matching score is generous, because its cut-off was chosen after seeing the answers.

## Why a Sprite

- **It remembers.** Every telling is on the Sprite's own disk, so it survives sleep and restarts.
- **It sleeps on the wall.** The next visitor wakes it, and an automation wakes it once a night.
- **It holds no keys.** Pinecone and Gemini are called through Sprites connectors, so there's no key on the machine to steal.

## Run your own

You need a Fly.io account, a [Pinecone](https://app.pinecone.io) key and a [Gemini](https://aistudio.google.com/apikey) key. Steps are in [DEPLOY.md](DEPLOY.md). To look at the page without any accounts, use Node 20 or later. There is nothing to install.

```bash
npm run dev    # http://localhost:8080, with FAKE Pinecone and Gemini
npm test       # 30 tests, no accounts needed
```

## What it can't do

- It compares tellings with the first one it heard. It can't know what really happened. Only the fish knows.
- It can miss a retelling that shares almost no details, and it can be wrong.
- The front-page demo is judged by the real models, but the model's answers are kept, so later visitors get the same ones at once. Pinecone is still searched live.
- Listening uses your browser's speech recognition. It isn't in every browser, and most of them send the sound to their maker.
- This is a public demo. Each visitor's stories are kept apart by a cookie, not a login, so don't tell Gill anything private.

Uncle Bala's family is made up. Built with help from AI coding tools. MIT licence. Fonts: Chango and Baloo 2, SIL Open Font License.
