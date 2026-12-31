// A made-up uncle, so a visitor can catch somebody within ten seconds.
const U = "Uncle Bala"; const f = (key, label, value, unit, quote) => ({ key, label, value, unit, quote });
export const SEED = [
  { id: "seed-fish-1", story: "seed-fish", title: "The fish at the lake", teller: U, audience: "Meera", at: "2026-08-12T14:00:00Z", text: "We were in the little blue boat on the lake and I caught a fish, maybe 2 kg. Took me 10 minutes to pull it in. Raju dropped his sandwich.", facts: [f("fish_weight", "the fish", 2, "kg", "2 kg"), f("fight_time", "the fight", 10, "minutes", "10 minutes"), f("raju_did", "what Raju did", null, "", "Raju dropped his sandwich")] },
  { id: "seed-fish-2", story: "seed-fish", title: "The fish at the lake", teller: U, audience: "Arjun", at: "2026-11-03T14:00:00Z", text: "So we are out in the blue boat, and this fish, easily 6 kg, takes the line. I fought it for 1 hour. Raju was so shocked he dropped his whole lunch in the water.", facts: [f("fish_weight", "the fish", 6, "kg", "6 kg"), f("fight_time", "the fight", 1, "hour", "1 hour"), f("raju_did", "what Raju did", null, "", "dropped his whole lunch in the water")] },
  { id: "seed-fish-3", story: "seed-fish", title: "The fish at the lake", teller: U, audience: "Priya", at: "2026-12-20T14:00:00Z", text: "Eleven kilos, I swear on this sweater. The blue boat nearly tipped over. I held that fish for 3 hours while Raju fainted into the picnic.", facts: [f("fish_weight", "the fish", 11, "kilos", "Eleven kilos"), f("fight_time", "the fight", 3, "hours", "3 hours"), f("raju_did", "what Raju did", null, "", "Raju fainted into the picnic")] },
  { id: "seed-train-1", story: "seed-train", title: "The wrong train", teller: U, audience: "Meera", at: "2026-06-02T14:00:00Z", text: "I was going to a wedding in Mysuru, fell asleep, and woke up in a completely different state. I had the wedding gift with me, a pressure cooker, so I gave it to the station master.", facts: [f("gift", "the gift", null, "", "a pressure cooker")] },
  { id: "seed-dog-1", story: "seed-dog", title: "The dog and the fridge", teller: U, audience: "Arjun", at: "2026-09-18T14:00:00Z", text: "Our old dog Bruno learned to open the fridge. For 2 weeks we blamed my brother for the missing paneer, until we found the dog sitting there with the door open, very calm.", facts: [f("blame_time", "how long we blamed him", 2, "weeks", "2 weeks"), f("missing", "what went missing", null, "", "the missing paneer")] },
  { id: "seed-power-1", story: "seed-power", title: "The power cut wedding", teller: U, audience: "Priya", at: "2026-05-25T14:00:00Z", text: "At my cousin's wedding the lights went out just as the photographer said smile. We did the whole ceremony by scooter headlights, 14 scooters in a circle.", facts: [f("scooters", "scooters", 14, "scooters", "14 scooters")] },
  // Another fishing story on purpose. It is close in topic, and Gill must not mix the two up.
  { id: "seed-sea-1", story: "seed-sea", title: "The sea trip and the boot", teller: U, audience: "Meera", at: "2026-07-14T14:00:00Z", text: "We went out sea fishing for 2 whole days and caught nothing at all, only an old boot. I still have the boot. It is a very good boot.", facts: [f("trip_time", "the trip", 2, "days", "2 whole days"), f("catch", "the catch", null, "", "an old boot")] },
  { id: "seed-barber-1", story: "seed-barber", title: "Half a moustache", teller: U, audience: "Meera", at: "2026-04-09T14:00:00Z", text: "The barber sneezed and took off half my moustache, 1 day before the big family photo. I stood sideways in every picture.", facts: [f("lost", "what he lost", null, "", "half my moustache")] },
].map((t) => ({ room: "demo", ...t }));

/** What the front page plays: Uncle Bala's fourth go at the fish, told to Arjun, who heard it in November. */
export const EXAMPLE = { teller: "Uncle Bala", audience: "Arjun", text: "Did I ever tell you about the lake? Little blue boat, just me and Raju. This monster of a fish, 19 kg if it was a gram, pulls us around for 5 hours. Raju passed out cold in the picnic basket.", peeks: [15, 23] };
export const upTo = (text, words) => text.split(/\s+/).slice(0, words).join(" ");
/** One click later, somebody else tries to make the fish his own. */
export const THIEF = { teller: "Cousin Dev", audience: "Priya", text: "You won't believe what happened to me at the lake. I'm out in this little blue boat with Raju, and I hook a fish, 30 kg easy, and Raju faints." };
/** The same fish, the same uncle, other languages. All of Gill's older tellings are in English. */
export const LANGUAGES = {
  hi: { name: "हिन्दी", text: "अरे, झील वाली बात सुनाई थी क्या? मैं और राजू छोटी नीली नाव में थे। 19 किलो की मछली फँसी, 5 घंटे तक खींचती रही। राजू तो बेहोश होकर खाने की टोकरी में गिर गया।" },
  kn: { name: "ಕನ್ನಡ", text: "ಕೆರೆಯಲ್ಲಿ ನಾನು ಮತ್ತು ರಾಜು ಚಿಕ್ಕ ನೀಲಿ ದೋಣಿಯಲ್ಲಿದ್ದೆವು. 19 ಕೆಜಿ ಮೀನು ಹಿಡಿದೆ, 5 ಗಂಟೆ ಎಳೆದಾಡಿತು. ರಾಜು ಮೂರ್ಛೆ ಹೋದ." },
  es: { name: "Español", text: "¿Te conté lo del lago? Raju y yo en la barquita azul, y engancho un pez de 19 kg. Cinco horas de pelea. Raju se desmayó encima del picnic." },
  "hi-Latn": { name: "Hinglish", text: "Arre suno, main aur Raju neeli naav mein the, jheel pe. 19 kg ki machhli pakdi maine, 5 ghante tak ladai chali. Raju toh behosh hoke picnic mein gir gaya." },
};
/** Is this text part of the front-page show? Those answers are kept on disk, so they are instant even after a restart. */
export const showpiece = (text) => [EXAMPLE, THIEF, ...Object.values(LANGUAGES)].some((t) => t.text.startsWith(text));
