# Heard It!

**Tell this family one small true thing. Watch what it becomes. Then a fish proves who changed it.**

You tell six relatives one sentence. It goes from room to room, and everybody changes it a little. Then Gill, a plastic trout in an ugly sweater, gets the six versions shuffled, with no names and no order, and works out who heard it from whom, and who added the police van.

**[Play it](https://next--heard-it--default--atul-mishra.sprites.app)**. No sign-up. Press the yellow button, or tell them something yourself.

![A house at night, cut open like a doll's house, with six relatives in knitted sweaters. Next door, a shed with a plastic trout in it.](docs/house.png)

Built for Fly.io Hack-mas 2026.

> **You said:** I missed my bus and walked to college in the rain.
>
> **By breakfast:** They missed their bus and walked to college in the rain while 500 police vans followed right behind them, and I had to stop traffic so they could cross with my stolen sandwich for their wedding deception.

That's a real run. Grandma is a little deaf. It was a wedding *reception*.

## Is he cheating?

No, and you can check.

| | The family's Sprite | Gill's Sprite |
|---|---|---|
| Knows | who told whom | the original, and six shuffled versions |
| Can reach the other | no | only the evidence service, through a Sprites service grant |
| Gives up the truth | only after Gill's answer is stored, and he gets one go | |

Ask the family's public address for `/truth/<evening id>` before Gill has answered, and it says 403: sealed.

## How he does it

No chatbot is asked. Gemini plays the relatives, one call each, and each call sees only the version that relative was told. The detective work is code and Pinecone:

1. **Copied mistakes.** Scholars trace old manuscripts back to each other by the mistakes that got copied. Gill does the same: every version is compared with the original, and a parent should explain its child's mistakes. He searches the ways six versions can be connected.
2. **Meaning.** Pinecone measures how close every two versions are.
3. **Habits.** For every possible phone call, he takes the words that were added and asks Pinecone whose habits they sound like. Auntie Meena always gets somebody engaged. Uncle Bala's numbers only go up.
4. **Both together.** He picks the family tree and the culprits that fit best as a whole.

## How good is he?

Twelve evenings with the real models, on sentences he had never seen, on 31 December 2026:

| | Right | By pure luck |
|---|---|---|
| Culprits named | **66 of 72** | about 12 |
| Phone calls traced | **59 of 72** | about 14 |

Every evening is in [docs/trace-runs.json](docs/trace-runs.json), including the ones he got wrong. Run it yourself with `node trace-check.mjs <family url> <gill url>`. His settings were chosen on three evenings I wrote by hand, before this test.

## His day job

By day, Gill hangs on the wall and [interrupts people who repeat their stories](https://next--heard-it--default--atul-mishra.sprites.app/gill), even when they retell them in Hindi, Kannada or Spanish. He knows who already heard it, and how much the fish has grown. With real models, `check.mjs` got 20 of 20 pairs right (plain word matching, with its best cut-off, gets 13) and 8 of 8 in other languages. A Sprites automation wakes him every night to write a note for tomorrow's dinner.

## Run it without any accounts

You need Node 20 or later. There is nothing to install.

```bash
npm run dev    # http://localhost:8080, with FAKE Pinecone and Gemini, and gossip written by hand
npm test       # 37 tests
```

To run your own, see [DEPLOY.md](DEPLOY.md). Pinecone and Gemini are called through Sprites connectors, so there are no keys on either computer.

## What it can't do

- He can be wrong. If two relatives change the same words, the order can't always be recovered from the text alone.
- The yellow button replays real evenings recorded with `record.mjs`. The box under it runs live, and the free model limit allows only a couple of evenings a minute.
- This is a public demo. Evenings are kept on the family's disk, so tell them something silly, not something private.

The family is made up. Built with help from AI coding tools. MIT licence. Fonts: Chango and Baloo 2, SIL Open Font License.
