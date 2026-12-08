/**
 * ✦ Everything personal lives here ✦
 *
 *  - Birthday date  -> birthday (month 1-12, day 1-31, year of birth)   (or open the site with ?bday=MM-DD to test)
 *  - Photos         -> drop images into  src/assets/photos/  (jpg / png / webp). They are picked up automatically.
 *  - Music          -> drop a song as  src/assets/music.mp3  and it replaces the built-in soft music-box melody.
 *  - Letter / wishes -> edit the text below.
 */

const photoModules = import.meta.glob(
  "./assets/photos/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP}",
  { eager: true, query: "?url", import: "default" }
) as Record<string, string>;

const musicModules = import.meta.glob("./assets/music.{mp3,m4a,ogg,wav,aac}", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

function readBirthday(): { month: number; day: number; year: number } {
  const fallback = { month: 12, day: 9, year: 2002 }; // 9 December 2002
  try {
    const q = new URLSearchParams(window.location.search).get("bday");
    if (q) {
      const [m, d] = q.split("-").map(Number);
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31) return { month: m, day: d, year: fallback.year };
    }
  } catch {
    /* ignore */
  }
  return fallback;
}

export const CONFIG = {
  name: "Gunjan",
  birthday: readBirthday(),
  arrowsNeeded: 3,

  // the day your journey started (shown as a little signpost at the foot of the tree)
  journey: { month: 9, day: 12, year: 2022, label: "12 · 09", caption: "where we began" },

  wishes: [
    "Is aane wale saal me hum saath honge, aur hamesha saath rahenge. ♥",
    "Har wish jo tum dhoondti ho, wo wapas tumhare paas aaye.",
    "Tum bas apne aap me itni pyaari ho ki duniya thodi soft ho jaati hai.",
    "Aaj ke din, aur har din, tum meri favourite insaan ho, hamesha.",
  ],

  photos: Object.keys(photoModules)
    .sort()
    .map((k) => photoModules[k]),

  captions: [
    "Where it all began",
    "That golden hour",
    "Just us, being us",
    "Laughing for no reason",
    "Soft little evenings",
    "My favourite view",
    "Pure happiness",
    "Forever to go",
    "Home, with you",
    "More to come",
  ],

  musicUrl: Object.values(musicModules)[0] as string | undefined,

  // 🔗 THE SURPRISE VIDEO
  // Paste a normal Google Drive SHARE link here (…/file/d/<ID>/view?usp=…).
  // It is turned into a direct-play link automatically, so the QR opens the
  // video itself instead of the Drive preview page.
  //   • Drive file must be shared as "Anyone with the link"
  //   • YouTube link → works as-is
  //   • A file in this project → drop it in public/video.mp4 and use "/video.mp4"
  videoUrl: "https://drive.google.com/file/d/1bp9soFojQab4oMzLQB4UiuEK6ynLwv7H/view?usp=drive_link",

  letter: {
    greeting: "Happy Birthday my short girl,",
    paragraphs: [
      "Thanks for coming into my life. Thanks for loving me this much.",
      "I know you care a lot even after you are mad at me. Take care of yourself, else I will take care of you. No worries.",
      "You also support me a lot.",
      "Now, who are you? My travel partner, my daru partner, my crime partner, and my life partner.",
      "That feeling when you won't sleep while I drive is different. And your support when I feel weak is also very different and pretty.",
      "Again, Happy Birthday sweetheart.",
    ],
    ],
    signoff: "Forever yours,",
    signature: "your favourite human",
    ps: "P.S. Ab jaao… cake kaato!",
  },

  finale: {
    title: "Happy Birthday, Gunjan",
    line: "Thank you for being the best part of every day.",
  },
};
