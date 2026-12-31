// npm run check: asks the REAL Pinecone and Gemini to judge 20 pairs, and prints what they got right.
// Then it does the same pairs with plain word matching, given the best cut-off we could find for it, to show what Pinecone adds.
// node check.mjs languages: only the pairs retold in another language.
// Run it on the Sprite. It uses its own room and does not touch the demo. About 64 Gemini calls.
import { mkdtempSync } from "node:fs"; import { tmpdir } from "node:os"; import { join } from "node:path"; import { randomBytes } from "node:crypto";
process.env.DATA_DIR = mkdtempSync(join(tmpdir(), "gill-check-")); const { tell } = await import("./lib/brain.mjs"); const { sharedWords } = await import("./lib/drift.mjs");
const PAIRS = [ // [first telling, second telling, same event?]
  ["My scooter ran out of petrol right outside the police station, and an inspector pushed it home for me.", "You know the time a cop had to shove my dead bike all the way to my house? Not a drop of fuel in it.", true],
  ["We got locked in the museum overnight and slept next to the dinosaur.", "One night my sister and I spent inside a museum because the guard forgot us. We used our jackets as pillows beside the T. rex.", true],
  ["The parrot learned my phone password and ordered 3 kg of mangoes.", "That bird of ours once did online shopping. Thirty kilos of mangoes came to the door.", true],
  ["I sang at my friend's wedding and the power went out in the first line.", "They asked me to perform at Kiran's wedding. I opened my mouth and the whole street lost electricity.", true],
  ["A monkey stole my glasses in Shimla and gave them back for a banana.", "In the hills an ape took my spectacles right off my nose. I had to pay him in fruit.", true],
  ["I failed my driving test because I reversed into the examiner's own car.", "My driving exam ended when I hit a parked car. It belonged to the man testing me.", true],
  ["Grandma beat the whole hostel at cards and won 200 rupees.", "Did I tell you grandma came to visit and cleaned out every boy in the hostel at rummy? She left with 5,000 rupees.", true],
  ["I waved at a stranger for 10 minutes on the platform thinking it was my cousin.", "At the station I kept waving to my cousin. Turned out to be some poor man I'd never met, and he waved back for half an hour.", true],
  ["The cake fell on the floor before the party, so we decorated the biscuit tin.", "We once sang happy birthday to a biscuit tin with icing on it, because the real cake was on the kitchen floor.", true],
  ["I sent a love letter to the wrong flat and an old man replied.", "My first love letter went to the wrong door. An old gentleman wrote back, very politely, with corrections.", true],
  ["We went fishing at the lake and I caught a 2 kg fish from a blue boat.", "We went fishing in the sea last year and caught nothing. We lost the anchor instead.", false],
  ["My scooter ran out of petrol outside the police station.", "My scooter got a flat tyre outside my office and I walked home.", false],
  ["A monkey stole my glasses in Shimla.", "A monkey came into our kitchen in Bengaluru and ate the idlis.", false],
  ["I sang at my friend's wedding and the power went out.", "I danced at my brother's wedding and my shoe flew into the soup.", false],
  ["Grandma beat the whole hostel at cards.", "Grandma taught my hostel friends to cook sambar.", false],
  ["I failed my driving test because I hit the examiner's car.", "I passed my driving test on the first try, in heavy rain.", false],
  ["We got locked in the museum overnight.", "We got locked out of our hotel overnight and slept in the car.", false],
  ["The cake fell on the floor before the party.", "The cake at my office party had my name spelled wrong.", false],
  ["I missed my flight to Delhi because I slept at the gate.", "I missed my train to Mysuru because the auto broke down.", false],
  ["Our dog learned to open the fridge.", "Our dog ate my homework, really, the whole notebook.", false] ];
const LANGUAGES = [ // first told in English, then retold in Hindi, Spanish, French, German or Hinglish
  ["My scooter ran out of petrol right outside the police station, and an inspector pushed it home for me.", "याद है, पुलिस स्टेशन के ठीक सामने मेरी गाड़ी का तेल खत्म हो गया था? एक इंस्पेक्टर ने धक्का देकर घर तक पहुँचाया।", true],
  ["A monkey stole my glasses in Shimla and gave them back for a banana.", "En Shimla un mono me quitó las gafas y solo me las devolvió cuando le di un plátano.", true],
  ["The cake fell on the floor before the party, so we decorated the biscuit tin.", "Le gâteau est tombé par terre avant la fête, alors on a mis du glaçage sur la boîte à biscuits.", true],
  ["We got locked in the museum overnight and slept next to the dinosaur.", "Wir wurden nachts im Museum eingeschlossen und haben neben dem Dinosaurier geschlafen.", true],
  ["The parrot learned my phone password and ordered 3 kg of mangoes.", "Hamare tote ne mera phone khol liya aur 3 kilo aam order kar diye.", true],
  ["My scooter ran out of petrol outside the police station.", "मेरी गाड़ी का टायर दफ्तर के बाहर पंक्चर हो गया और मैं पैदल घर गया।", false],
  ["A monkey stole my glasses in Shimla.", "Un mono entró en nuestra cocina y se comió las galletas.", false],
  ["I failed my driving test because I hit the examiner's car.", "J'ai eu mon permis du premier coup, sous une pluie battante.", false] ];
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
async function judge(pairs) {
  let right = 0, wrongAccusations = 0, missed = 0;
  for (const [a, b, same] of pairs) { const room = randomBytes(12).toString("hex"), who = { room, rooms: [room], teller: "Checker", audience: "Tester" };
    await tell({ ...who, text: a }); await pause(4000); // new vectors take a moment to become searchable
    const r = await tell({ ...who, text: b }); const said = r.verdict !== "new"; if (said === same) right++; else if (said) wrongAccusations++; else missed++;
    console.log(said === same ? "ok   " : "WRONG", same ? "same     " : "different", `looked at ${r.looked}`, "|", b.slice(0, 70)); await pause(8000); } // the free Gemini limit is per minute
  return `${right} of ${pairs.length} right. ${wrongAccusations} wrong accusations. ${missed} missed.`;
}
if (process.argv[2] === "languages") { console.log(`\nOther languages: ${await judge(LANGUAGES)}`); process.exit(); }
console.log(`\n${await judge(PAIRS)}`); console.log(`\nOther languages: ${await judge(LANGUAGES)}\n`);

const STOLEN = [ // somebody else tells it as their own. [owner, borrower, same event?]
  ["A monkey stole my glasses in Shimla and gave them back for a banana.", "So I'm up in Shimla and this monkey takes MY glasses, and I get them back with a banana. True story.", true],
  ["We got locked in the museum overnight and slept next to the dinosaur.", "I once spent a whole night locked in a museum. Slept right beside the dinosaur, me.", true],
  ["My scooter ran out of petrol outside the police station and an inspector pushed it home.", "My car ran out of petrol on the highway and I waited for my brother.", false],
  ["The parrot learned my phone password and ordered 3 kg of mangoes.", "We had a parrot when I was small. It could say good morning in three languages.", false] ];
let borrowed = 0;
for (const [a, b, same] of STOLEN) { const room = randomBytes(12).toString("hex"); await tell({ room, rooms: [room], teller: "Owner", audience: "Tester", text: a }); await new Promise((r) => setTimeout(r, 4000));
  const r = await tell({ room, rooms: [room], teller: "Borrower", audience: "Tester", text: b }); const ok = (r.verdict === "stolen") === same; if (ok) borrowed++; console.log(ok ? "ok   " : "WRONG", same ? "stolen   " : "honest   ", "|", b.slice(0, 70));
  await new Promise((r) => setTimeout(r, 8000)); }
const shared = PAIRS.map(([a, b, same]) => [sharedWords(a, b).length, same]); const words = Math.max(...[...Array(12).keys()].map((cut) => shared.filter(([n, same]) => (n >= cut) === same).length));
console.log(`Stolen stories: ${borrowed} of ${STOLEN.length} right.\nPlain word matching, best cut-off: ${words} of ${PAIRS.length} right.`);
