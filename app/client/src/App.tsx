import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";

const FIELDS = actionFields<typeof Actions>();

type Passport = ApiResponse<typeof api, "listPassports">["top"][number];
type CardSize = "feed-1080x1350" | "story-1080x1920";

/* ---------------------------------- data ---------------------------------- */

const FLAGS: Record<string, string> = {
  Australia: "🇦🇺",
  India: "🇮🇳",
  UAE: "🇦🇪",
  Indonesia: "🇮🇩",
  Nepal: "🇳🇵",
  Japan: "🇯🇵",
  France: "🇫🇷",
};

// The four countries the connected-account demo detects on @ttl_dreamer__.
const INSTAGRAM_DETECTED = ["Australia", "India", "UAE", "Indonesia"];
const ABI_COUNTRIES = ["Australia", "India", "UAE", "Indonesia", "Nepal"];

type Question = {
  id: string;
  /** Country name when a YES earns a stamp; null for the disgrace checks. */
  country: string | null;
  flag: string;
  label: string;
  question: string;
  yesRoast: string;
  noRoast: string;
};

const QUESTIONS: Question[] = [
  {
    id: "australia",
    country: "Australia",
    flag: "🇦🇺",
    label: "Australia",
    question:
      "Australia. Your alleged home turf. Have you actually SLEPT there — or do you just pay rent to a couch and call it a life?",
    yesRoast: "Fine. Stamped. Living somewhere counts — barely. Wipe that proud look off your face.",
    noRoast: "You don't sleep in the country you live in? That's not travel, that's a hostage situation. DENIED.",
  },
  {
    id: "india",
    country: "India",
    flag: "🇮🇳",
    label: "India",
    question:
      "India. And before you open your mouth — a layover does not count. A layover NEVER counts. Did you actually sleep there?",
    yesRoast: "Stamped. Though I strongly suspect the hotel did most of the work and you just drooled on the pillow.",
    noRoast: "Honest. Utterly useless, but honest. DENIED.",
  },
  {
    id: "uae",
    country: "UAE",
    flag: "🇦🇪",
    label: "UAE",
    question:
      "The UAE. Dubai, obviously. Was that a real trip — or a three-hour airport shopping spree you've been inflating ever since?",
    yesRoast: "Stamped, in gold ink, since you people insist on luxury. Don't let it go to your head.",
    noRoast: "So the famous 'Dubai trip' was a departure lounge and a Toblerone. Noted forever. DENIED.",
  },
  {
    id: "indonesia",
    country: "Indonesia",
    flag: "🇮🇩",
    label: "Indonesia",
    question:
      "Indonesia. Bali, I'd bet my badge on it. Let me guess — you went there to 'find yourself'?",
    yesRoast: "Stamped. Bali counts. Your self remains unfound, your dignity unrecovered, but the stamp is real.",
    noRoast: "No Indonesia? In this economy of travellers? Statistically suspicious. DENIED.",
  },
  {
    id: "nepal",
    country: "Nepal",
    flag: "🇳🇵",
    label: "Nepal",
    question:
      "Nepal. Mountains. Altitude. Thin air. Or did you just admire the Himalayas from a screensaver like everyone else?",
    yesRoast: "Stamped. I am genuinely furious that I can't deny this one. Moving on.",
    noRoast: "The mountains waited eight thousand metres and you stood them up. DENIED.",
  },
  {
    id: "japan",
    country: "Japan",
    flag: "🇯🇵",
    label: "Japan",
    question:
      "Japan. Go on, then. And no — watching anime at 2am is not a visit, and it never will be.",
    yesRoast: "Stamped. Fine. That's actually a good one, and I hate admitting it.",
    noRoast: "The correct answer from almost everyone who claims it at parties. DENIED.",
  },
  {
    id: "france",
    country: "France",
    flag: "🇫🇷",
    label: "France",
    question:
      "France. Did you sleep there — or did you once eat a croissant near a French person and build a personality around it?",
    yesRoast: "Stamped. Oui. Don't make it weird, and stop pronouncing it like that.",
    noRoast: "The croissant incident stands alone in the record. DENIED.",
  },
  {
    id: "airport-floor",
    country: null,
    flag: "🛬",
    label: "Airport Floor",
    question:
      "Disgrace check, no stamp at stake: have you ever slept on an airport floor like a discarded boarding pass?",
    yesRoast:
      "That is NOT a country and NOT a stamp. It is a cry for help with a gate number. It's going in your file anyway.",
    noRoast: "Lucky. Or lying. Either way, no stamp exists for that, and thank goodness.",
  },
  {
    id: "top-bunk",
    country: null,
    flag: "🛏️",
    label: "Top Bunk",
    question:
      "Final humiliation: as a legal adult, have you slept in the top bunk of a hostel bunk bed?",
    yesRoast:
      "Not a country. Not a stamp. Just a fact you will take to your grave, now permanently on record.",
    noRoast: "Spared. This interrogation is over — mostly because I've heard enough.",
  },
];

function rankFor(score: number): string {
  if (score <= 0) return "Couch Goblin";
  if (score === 1) return "Armchair Tourist";
  if (score === 2) return "Layover Enthusiast";
  if (score === 3) return "Suitcase Amateur";
  if (score === 4) return "Suspiciously Mobile";
  if (score === 5) return "Probationary Globetrotter";
  if (score === 6) return "Certified Border Menace";
  return "Unemployable, Probably Abroad";
}

function verdictFor(score: number, badges: string[]): string {
  let base: string;
  if (score <= 0)
    base =
      "Zero countries. Zero. You are furniture with opinions. My stamp pad stayed dry and honestly, so did my respect for you.";
  else if (score === 1)
    base =
      "One country. A single stamp rattling around in an empty passport like a coin in a tin. Tragic, but technically travel.";
  else if (score === 2)
    base =
      "Two countries. That's not a traveller, that's a layover with a marketing team. I've seen houseplants with broader horizons.";
  else if (score === 3)
    base =
      "Three countries. The bare minimum to bore people at dinner parties, and I suspect you do. Frequently.";
  else if (score === 4)
    base =
      "Four countries. Respectable on paper, deeply suspicious in person. One more and you'd match Abi — imagine losing to Abi.";
  else if (score === 5)
    base =
      "Five countries. Exactly Abi's score. Not better, not worse — perfectly, aggressively average at the top end. He'll be furious.";
  else if (score === 6)
    base =
      "Six countries. You've beaten Abi, which means he'll pretend not to care while caring enormously. Well played, menace.";
  else
    base =
      "Seven countries. You've beaten Abi so thoroughly I'm legally required to be impressed. I still don't like you, but the stamps don't lie.";
  if (badges.length > 0) {
    base += ` Also on your permanent record: ${badges.join(" and ")}. No stamp for those. Obviously.`;
  }
  return base;
}

function captionFor(p: { name: string; score: number; rank: string; countries: string[] }): string {
  const list = p.countries.map((c) => `${FLAGS[c] ?? ""} ${c}`).join(" · ");
  return (
    `I got interrogated by a passport officer AI and scored ${p.score} countr${p.score === 1 ? "y" : "ies"}: ${list}. ` +
    `Rank: ${p.rank}. Beat my ${p.score} — bet you can't. — ${p.name}, officially judged by STAMPED! ` +
    `#STAMPED #TravelChallenge #BeatMyScore #Wanderlust #TravelGram`
  );
}

/* ------------------------------ typewriter -------------------------------- */

function useTypewriter(text: string, speed = 15) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    const id = window.setInterval(() => {
      setN((v) => {
        if (v >= text.length) {
          window.clearInterval(id);
          return v;
        }
        return v + 1;
      });
    }, speed);
    return () => window.clearInterval(id);
  }, [text, speed]);
  return { shown: text.slice(0, n), done: n >= text.length, finish: () => setN(text.length) };
}

/* ----------------------------- canvas card -------------------------------- */

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

async function renderCardPng(args: {
  name: string;
  score: number;
  rank: string;
  verdict: string;
  countries: string[];
  size: CardSize;
}): Promise<Blob> {
  const W = 1080;
  const H = args.size === "feed-1080x1350" ? 1350 : 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available in this browser.");
  try {
    await document.fonts.ready;
  } catch {
    /* fall back to system fonts */
  }

  // Background — deep ink, no yellow anywhere.
  ctx.fillStyle = "#17141f";
  ctx.fillRect(0, 0, W, H);

  // Header band — hot pink.
  ctx.fillStyle = "#e8367f";
  ctx.fillRect(0, 0, W, 150);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 84px Archivo, system-ui, sans-serif";
  ctx.textBaseline = "middle";
  ctx.fillText("STAMPED!", 56, 80);
  ctx.font = "700 30px Archivo, system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("OFFICIAL VERDICT", W - 56, 80);
  ctx.textAlign = "left";

  const top = args.size === "feed-1080x1350" ? 250 : 330;

  ctx.fillStyle = "#a49fc0";
  ctx.font = "700 30px Archivo, system-ui, sans-serif";
  ctx.fillText("PASSPORT OF", 56, top);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 76px Archivo, system-ui, sans-serif";
  const nameLines = wrapText(ctx, args.name.toUpperCase(), W - 112).slice(0, 2);
  nameLines.forEach((line, i) => ctx.fillText(line, 56, top + 62 + i * 82));

  const scoreY = top + 62 + nameLines.length * 82 + 90;
  ctx.fillStyle = "#e8367f";
  ctx.font = "900 300px Archivo, system-ui, sans-serif";
  ctx.fillText(String(args.score), 48, scoreY + 120);
  const scoreWidth = ctx.measureText(String(args.score)).width;
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 44px Archivo, system-ui, sans-serif";
  const scoreLabel = args.score === 1 ? "COUNTRY" : "COUNTRIES";
  ctx.fillText(scoreLabel, 72 + scoreWidth, scoreY + 40);
  ctx.fillText("SLEPT IN", 72 + scoreWidth, scoreY + 96);
  ctx.fillStyle = "#a49fc0";
  ctx.font = "700 30px Archivo, system-ui, sans-serif";
  ctx.fillText("AND PROVEN UNDER INTERROGATION", 72 + scoreWidth, scoreY + 152);

  // Rank pill — purple.
  const rankY = scoreY + 300;
  ctx.font = "800 40px Archivo, system-ui, sans-serif";
  const rankText = `RANK: ${args.rank.toUpperCase()}`;
  const pillW = Math.min(ctx.measureText(rankText).width + 56, W - 112);
  ctx.fillStyle = "#7c3aed";
  ctx.beginPath();
  ctx.roundRect(56, rankY - 40, pillW, 84, 42);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fillText(rankText, 84, rankY + 3);

  // Stamps.
  const stampsY = rankY + 110;
  ctx.fillStyle = "#a49fc0";
  ctx.font = "700 30px Archivo, system-ui, sans-serif";
  ctx.fillText("STAMPS ON RECORD", 56, stampsY);
  ctx.font = "800 46px Archivo, system-ui, sans-serif";
  let y = stampsY + 66;
  if (args.countries.length === 0) {
    ctx.fillStyle = "#f472b6";
    ctx.fillText("NONE. NONE AT ALL.", 56, y);
    y += 64;
  } else {
    for (const country of args.countries) {
      ctx.fillStyle = "#34d399";
      ctx.fillText("✓", 56, y);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(`${FLAGS[country] ?? ""} ${country}`, 122, y);
      y += 64;
    }
  }

  // Verdict.
  const verdictY = y + 36;
  ctx.fillStyle = "#a49fc0";
  ctx.font = "700 30px Archivo, system-ui, sans-serif";
  ctx.fillText("THE OFFICER'S VERDICT", 56, verdictY);
  ctx.fillStyle = "#f2effa";
  ctx.font = "italic 700 38px Georgia, serif";
  const verdictLines = wrapText(ctx, args.verdict, W - 112).slice(0, args.size === "feed-1080x1350" ? 5 : 9);
  verdictLines.forEach((line, i) => ctx.fillText(line, 56, verdictY + 56 + i * 52));

  // Footer challenge band — sky blue strip at the very bottom.
  ctx.fillStyle = "#0284c7";
  ctx.fillRect(0, H - 170, W, 170);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 62px Archivo, system-ui, sans-serif";
  ctx.fillText(`BEAT MY ${args.score} — BET YOU CAN'T`, 56, H - 108);
  ctx.font = "700 30px Archivo, system-ui, sans-serif";
  ctx.fillText("JUDGED BY OFFICER STAMPWELL · STAMPED!", 56, H - 48);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not render the card image."));
    }, "image/png");
  });
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

/* --------------------------------- screens -------------------------------- */

type Screen = "home" | "setup" | "quiz" | "verdict";

type Result = {
  name: string;
  countries: string[];
  badges: string[];
  score: number;
  rank: string;
  verdict: string;
  source: "instagram" | "manual" | "mixed";
  igCountries: string[];
};

export function App() {
  const queryClient = useQueryClient();
  const [screen, setScreen] = useState<Screen>("home");
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState("");
  const [usedInstagram, setUsedInstagram] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [savedId, setSavedId] = useState<number | null>(null);
  const [saveError, setSaveError] = useState("");

  const board = useQuery({
    queryKey: ["passports"],
    queryFn: () => api.listPassports({ limit: 10 }),
  });

  const save = useMutation({
    mutationFn: (r: Result) =>
      api.savePassport({
        name: r.name,
        countries: r.countries,
        score: r.score,
        rank: r.rank,
        verdict: r.verdict,
        source: r.source,
      }),
    onSuccess: (data) => {
      setSavedId(data.passport.id);
      queryClient.invalidateQueries({ queryKey: ["passports"] });
    },
    onError: () => setSaveError("Your verdict couldn't be saved to the board. It's still yours below."),
  });

  const startSetup = () => {
    setScreen("setup");
    window.scrollTo({ top: 0 });
  };

  const beginQuiz = (viaInstagram: boolean) => {
    if (!name.trim()) {
      setNameError("Stampwell refuses to judge anonymous furniture. Enter a name.");
      return;
    }
    setNameError("");
    setUsedInstagram(viaInstagram);
    setScreen("quiz");
    window.scrollTo({ top: 0 });
  };

  const finishQuiz = (stamped: string[], badges: string[]) => {
    const score = stamped.length;
    const r: Result = {
      name: name.trim(),
      countries: stamped,
      badges,
      score,
      rank: rankFor(score),
      verdict: verdictFor(score, badges),
      source: usedInstagram ? "mixed" : "manual",
      igCountries: usedInstagram ? INSTAGRAM_DETECTED : [],
    };
    setResult(r);
    setScreen("verdict");
    window.scrollTo({ top: 0 });
    save.mutate(r);
  };

  const restart = () => {
    setResult(null);
    setSavedId(null);
    setSaveError("");
    setUsedInstagram(false);
    setScreen("home");
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <SiteHeader onStart={startSetup} />
      {screen === "home" && (
        <Home board={board.data} boardLoading={board.isPending} onStart={startSetup} />
      )}
      {screen === "setup" && (
        <Setup
          name={name}
          setName={setName}
          nameError={nameError}
          onBegin={beginQuiz}
          onBack={restart}
        />
      )}
      {screen === "quiz" && (
        <Quiz viaInstagram={usedInstagram} onFinish={finishQuiz} onQuit={restart} />
      )}
      {screen === "verdict" && result && (
        <Verdict
          result={result}
          savedId={savedId}
          saving={save.isPending}
          saveError={saveError}
          onRestart={restart}
        />
      )}
      <SiteFooter />
    </div>
  );
}

/* --------------------------------- header --------------------------------- */

function SiteHeader({ onStart }: { onStart: () => void }) {
  return (
    <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--bg)]/95 pt-safe backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <a href="#top" className="font-[family-name:var(--font-display)] text-xl font-black tracking-tight">
          STAMPED<span className="text-[var(--accent)]">!</span>
        </a>
        <nav className="hidden items-center gap-6 text-sm font-medium text-[var(--dim)] sm:flex" aria-label="Site">
          <a className="py-2 hover:text-[var(--text)]" href="#how">How it works</a>
          <a className="py-2 hover:text-[var(--text)]" href="#leaderboard">Leaderboard</a>
          <a className="py-2 hover:text-[var(--text)]" href="#find">Find your passport</a>
        </nav>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-2 text-xs font-semibold text-[var(--mint)] md:flex">
            <span className="inline-block h-2 w-2 rounded-full bg-[var(--mint)]" aria-hidden />
            Officer Stampwell is on duty
          </span>
          <button
            type="button"
            onClick={onStart}
            className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--on-accent)]"
          >
            Get judged
          </button>
        </div>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border)] mt-16">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-8 text-sm text-[var(--dim)] sm:flex-row sm:items-center sm:justify-between">
        <p>
          <span className="font-[family-name:var(--font-display)] font-black text-[var(--text)]">STAMPED!</span>{" "}
          — countries only. No cities, no states, no layovers, no mercy.
        </p>
        <p>Officer Stampwell is a fictional border AI. His opinions are legally binding in his own mind.</p>
      </div>
    </footer>
  );
}

/* ---------------------------------- home ---------------------------------- */

function Home({
  board,
  boardLoading,
  onStart,
}: {
  board: ApiResponse<typeof api, "listPassports"> | undefined;
  boardLoading: boolean;
  onStart: () => void;
}) {
  return (
    <main id="top" className="mx-auto max-w-5xl px-4">
      {/* Hero */}
      <section className="py-12 sm:py-16">
        <p className="font-[family-name:var(--font-display)] text-sm font-bold uppercase tracking-widest text-[var(--accent)]">
          The passport interrogation
        </p>
        <h1 className="mt-4 font-[family-name:var(--font-serif-display)] text-4xl font-bold leading-tight sm:text-6xl">
          How many countries have you actually <em className="text-[var(--accent)] not-italic underline decoration-[var(--sky)] decoration-4 underline-offset-4">slept</em> in?
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-[var(--dim)]">
          Not flown over. Not connected through. Slept in. Officer Stampwell — the most unpleasant
          passport officer ever compiled — will ask you one country at a time, stamp what he believes,
          deny what he doesn't, and roast you either way. Most people score embarrassingly low.
          Abi, the benchmark, scored <strong className="text-[var(--text)]">5</strong>.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={onStart}
            className="rounded-full bg-[var(--accent)] px-7 py-3.5 font-[family-name:var(--font-display)] text-base font-black text-[var(--on-accent)]"
          >
            Start the interrogation
          </button>
          <a href="#leaderboard" className="py-3 text-sm font-semibold text-[var(--sky)]">
            See who's been judged →
          </a>
        </div>
        <p className="mt-4 text-sm text-[var(--dim)]">
          {board ? `${board.total} passport${board.total === 1 ? "" : "s"} judged and filed so far.` : "The filing cabinet is warming up."}
        </p>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-24 border-t border-[var(--border)] py-12">
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-black">How it works</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-3">
          {[
            {
              n: "1",
              color: "var(--accent)",
              title: "Connect or confess",
              body: "Connect Instagram (demo scan of a connected account) to auto-detect countries, or face the full manual interrogation. Countries only — Stampwell does not recognise cities, states, or your feelings.",
            },
            {
              n: "2",
              color: "var(--sky)",
              title: "One country at a time",
              body: "He asks. You answer honestly — he can tell when you're lying, mostly because everyone lies about the UAE. Stamps slam in for the countries he believes.",
            },
            {
              n: "3",
              color: "var(--purple)",
              title: "Verdict, filed forever",
              body: "You get a score, a rank, and a verdict mean enough to screenshot. Your passport is saved to the board below, where strangers can watch you lose to Abi.",
            },
          ].map((step) => (
            <article key={step.n} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <span
                className="flex h-9 w-9 items-center justify-center rounded-full font-[family-name:var(--font-display)] text-base font-black text-white"
                style={{ backgroundColor: step.color }}
                aria-hidden
              >
                {step.n}
              </span>
              <h3 className="mt-3 font-[family-name:var(--font-display)] text-lg font-bold">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{step.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Leaderboard */}
      <section id="leaderboard" className="scroll-mt-24 border-t border-[var(--border)] py-12">
        <h2 className="font-[family-name:var(--font-display)] text-2xl font-black">The board of judgement</h2>
        <p className="mt-2 text-[var(--dim)]">Every finished passport is filed here. Permanently. Like a criminal record, but for holidays.</p>
        {boardLoading && <p className="mt-6 text-[var(--dim)]">Stampwell is fetching the files…</p>}
        {board && board.total === 0 && (
          <p className="mt-6 text-[var(--dim)]">No passports filed yet. Be the first person Stampwell disappoints.</p>
        )}
        {board && board.total > 0 && (
          <div className="mt-8 grid gap-10 lg:grid-cols-2">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-base font-bold text-[var(--accent)]">Top scores</h3>
              <ol className="mt-4 space-y-3">
                {board.top.map((p, i) => (
                  <PassportRow key={p.id} passport={p} badge={`#${i + 1}`} />
                ))}
              </ol>
            </div>
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-base font-bold text-[var(--sky)]">Latest judged</h3>
              <ol className="mt-4 space-y-3">
                {board.recent.map((p) => (
                  <PassportRow key={p.id} passport={p} badge={new Date(p.created_at).toLocaleDateString()} />
                ))}
              </ol>
            </div>
          </div>
        )}
      </section>

      <FindPassport />
    </main>
  );
}

function PassportRow({ passport, badge }: { passport: Passport; badge: string }) {
  return (
    <li className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
      <div className="min-w-0">
        <p className="font-[family-name:var(--font-display)] font-bold">
          {passport.name}
          <span className="ml-2 text-sm font-semibold text-[var(--dim)]">{passport.rank}</span>
        </p>
        <p className="mt-1 truncate text-sm text-[var(--dim)]">
          {passport.countries.length > 0
            ? passport.countries.map((c) => `${FLAGS[c] ?? ""} ${c}`).join(" · ")
            : "No countries. None."}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="font-[family-name:var(--font-display)] text-2xl font-black text-[var(--accent)]">{passport.score}</p>
        <p className="text-xs text-[var(--dim)]">{badge}</p>
      </div>
    </li>
  );
}

function FindPassport() {
  const [findName, setFindName] = useState("");
  const [searched, setSearched] = useState(false);
  const find = useMutation({
    mutationFn: (n: string) => api.findPassport({ name: n }),
    onSuccess: () => setSearched(true),
    onError: () => setSearched(true),
  });
  return (
    <section id="find" className="scroll-mt-24 border-t border-[var(--border)] py-12">
      <h2 className="font-[family-name:var(--font-display)] text-2xl font-black">Been judged before?</h2>
      <p className="mt-2 text-[var(--dim)]">Your shame is on file. Enter the name you were judged under and we'll pull the record.</p>
      <form
        className="mt-5 flex flex-wrap gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (findName.trim()) find.mutate(findName.trim());
        }}
      >
        <label className="sr-only" htmlFor="find-name">Your judged name</label>
        <input
          id="find-name"
          {...FIELDS.findPassport.name}
          value={findName}
          onChange={(e) => setFindName(e.target.value)}
          placeholder="e.g. Abi"
          className="min-w-0 flex-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-base outline-none focus:border-[var(--accent)] sm:max-w-xs"
        />
        <button
          type="submit"
          disabled={find.isPending || !findName.trim()}
          className="rounded-full bg-[var(--text)] px-6 py-3 font-[family-name:var(--font-display)] text-sm font-bold text-[var(--bg)] disabled:opacity-50"
        >
          {find.isPending ? "Searching the files…" : "Find my passport"}
        </button>
      </form>
      {searched && find.data && !find.data.passport && (
        <p className="mt-4 text-[var(--dim)]">No record under that name. Either you're innocent, or you lied about your name too.</p>
      )}
      {find.data?.passport && (
        <div className="mt-5 max-w-xl">
          <PassportRow passport={find.data.passport} badge={new Date(find.data.passport.created_at).toLocaleDateString()} />
          <p className="mt-3 font-[family-name:var(--font-serif-display)] text-base italic text-[var(--dim)]">
            “{find.data.passport.verdict}”
          </p>
        </div>
      )}
    </section>
  );
}

/* ---------------------------------- setup --------------------------------- */

function Setup({
  name,
  setName,
  nameError,
  onBegin,
  onBack,
}: {
  name: string;
  setName: (v: string) => void;
  nameError: string;
  onBegin: (viaInstagram: boolean) => void;
  onBack: () => void;
}) {
  const [scan, setScan] = useState<"idle" | "scanning" | "done">("idle");
  const timer = useRef<number | null>(null);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  const startScan = () => {
    if (!name.trim()) {
      onBegin(true); // surfaces the name error
      return;
    }
    setScan("scanning");
    timer.current = window.setTimeout(() => setScan("done"), 2400);
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <button type="button" onClick={onBack} className="py-2 text-sm font-semibold text-[var(--dim)]">
        ← Back
      </button>
      <h1 className="mt-4 font-[family-name:var(--font-serif-display)] text-3xl font-bold sm:text-4xl">
        State your name. Then we'll see about the rest.
      </h1>
      <p className="mt-3 text-[var(--dim)]">
        Officer Stampwell is already unimpressed. Give him a name to put on the file — it will be
        saved with your verdict, publicly, forever.
      </p>

      <div className="mt-8">
        <label className="block text-sm font-semibold" htmlFor="visitor-name">Your name</label>
        <input
          id="visitor-name"
          {...FIELDS.savePassport.name}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Abi"
          className="mt-2 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3.5 text-lg outline-none focus:border-[var(--accent)]"
        />
        {nameError && (
          <p role="alert" className="mt-2 text-sm font-medium text-[var(--accent)]">{nameError}</p>
        )}
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2">
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6" aria-label="Instagram scan">
          <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">Connect Instagram</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
            Demo scan of the connected account <strong className="text-[var(--text)]">@ttl_dreamer__</strong> —
            it reads the location tags on real posts and auto-stamps the countries it finds.
            This demo is wired to that one connected account; a public version would let each
            visitor connect their own.
          </p>
          {scan === "idle" && (
            <button
              type="button"
              onClick={startScan}
              className="mt-5 w-full rounded-full bg-[var(--purple)] px-5 py-3 font-[family-name:var(--font-display)] text-sm font-bold text-white"
            >
              Scan @ttl_dreamer__
            </button>
          )}
          {scan === "scanning" && (
            <div className="mt-5" role="status">
              <div className="relative h-3 overflow-hidden rounded-full bg-[var(--surface-alt)]">
                <div className="scan-sweep absolute inset-y-0 w-1/4 rounded-full bg-[var(--purple)]" />
              </div>
              <p className="mt-3 text-sm text-[var(--dim)]">Reading location tags… judging the captions too…</p>
            </div>
          )}
          {scan === "done" && (
            <div className="rise-in mt-5">
              <p className="text-sm font-semibold text-[var(--mint)]">Detected from Instagram — auto-stamped:</p>
              <ul className="mt-3 space-y-2">
                {INSTAGRAM_DETECTED.map((c) => (
                  <li key={c} className="flex items-center gap-2 font-[family-name:var(--font-display)] font-bold">
                    <span aria-hidden>{FLAGS[c]}</span> {c}
                    <span className="rounded border-2 border-[var(--mint)] px-1.5 py-0.5 text-[10px] font-black tracking-wider text-[var(--mint)]">
                      STAMPED
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-[var(--dim)]">
                Four countries. Stampwell notes you never tagged Nepal. He'll ask about that personally.
              </p>
              <button
                type="button"
                onClick={() => onBegin(true)}
                className="mt-4 w-full rounded-full bg-[var(--accent)] px-5 py-3 font-[family-name:var(--font-display)] text-sm font-bold text-[var(--on-accent)]"
              >
                Continue to interrogation
              </button>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6" aria-label="Manual interrogation">
          <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">No Instagram? Confess manually</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
            The full nine-question interrogation. Every country, one at a time, with follow-up
            sarcasm. Takes about a minute and leaves a mark.
          </p>
          <button
            type="button"
            onClick={() => onBegin(false)}
            className="mt-5 w-full rounded-full border-2 border-[var(--text)] px-5 py-3 font-[family-name:var(--font-display)] text-sm font-bold"
          >
            Interrogate me manually
          </button>
        </section>
      </div>
    </main>
  );
}

/* ---------------------------------- quiz ---------------------------------- */

function Quiz({
  viaInstagram,
  onFinish,
  onQuit,
}: {
  viaInstagram: boolean;
  onFinish: (stamped: string[], badges: string[]) => void;
  onQuit: () => void;
}) {
  const questions = viaInstagram
    ? QUESTIONS.filter((q) => !q.country || !INSTAGRAM_DETECTED.includes(q.country))
    : QUESTIONS;
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"ask" | "result">("ask");
  const [lastAnswer, setLastAnswer] = useState<boolean | null>(null);
  const [stamped, setStamped] = useState<string[]>(viaInstagram ? [...INSTAGRAM_DETECTED] : []);
  const [badges, setBadges] = useState<string[]>([]);

  const current = questions[index];
  const line = current ? `“${current.question}”` : "";
  const tw = useTypewriter(line);

  if (!current) return null;
  const isLast = index === questions.length - 1;

  const answer = (yes: boolean) => {
    setLastAnswer(yes);
    setPhase("result");
    if (yes && current.country) {
      setStamped((s) => (s.includes(current.country as string) ? s : [...s, current.country as string]));
    }
    if (yes && !current.country) {
      setBadges((b) => [...b, `slept on ${current.label === "Airport Floor" ? "an airport floor" : "a hostel top bunk"}`]);
    }
  };

  const next = () => {
    if (isLast) {
      onFinish(stamped, badges);
    } else {
      setIndex((i) => i + 1);
      setPhase("ask");
      setLastAnswer(null);
    }
  };

  return (
    <main className="mx-auto flex max-w-3xl flex-col px-4 py-10">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-[var(--dim)]">
          Question {index + 1} of {questions.length}
          {viaInstagram && " · 4 stamps already on file from Instagram"}
        </p>
        <button type="button" onClick={onQuit} className="py-2 text-sm font-semibold text-[var(--dim)]">
          Abandon (coward's exit)
        </button>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--surface-alt)]" aria-hidden>
        <div
          className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
          style={{ width: `${((index + (phase === "result" ? 1 : 0)) / questions.length) * 100}%` }}
        />
      </div>

      {/* Passport so far */}
      <div className="mt-6 flex flex-wrap items-center gap-2" aria-label="Stamps collected so far">
        {stamped.length === 0 && <span className="text-sm text-[var(--dim)]">No stamps yet. Tragic start.</span>}
        {stamped.map((c) => (
          <span
            key={c}
            className="inline-flex -rotate-6 items-center gap-1.5 rounded-lg border-2 border-[var(--mint)] px-2.5 py-1 font-[family-name:var(--font-display)] text-xs font-black tracking-wide text-[var(--mint)]"
          >
            {FLAGS[c]} {c.toUpperCase()}
          </span>
        ))}
        <span className="ml-auto font-[family-name:var(--font-display)] text-sm font-bold text-[var(--dim)]">
          Score: {stamped.length}
        </span>
      </div>

      {/* The officer speaks */}
      <section className="mt-10" aria-live="polite">
        <p className="font-[family-name:var(--font-display)] text-sm font-bold uppercase tracking-widest text-[var(--purple)]">
          Officer Stampwell
        </p>
        <button
          type="button"
          onClick={tw.finish}
          aria-label="Skip typing"
          className="mt-3 block min-h-40 w-full text-left"
        >
          <span className="font-[family-name:var(--font-serif-display)] text-3xl font-bold leading-snug sm:text-4xl">
            {tw.shown}
            {!tw.done && <span className="type-caret text-[var(--accent)]">▍</span>}
          </span>
        </button>
      </section>

      {phase === "ask" && tw.done && (
        <div className="rise-in mt-6 flex flex-wrap gap-4">
          <button
            type="button"
            onClick={() => answer(true)}
            className="flex-1 rounded-full bg-[var(--mint)] px-8 py-4 font-[family-name:var(--font-display)] text-lg font-black text-white sm:flex-none sm:px-12"
          >
            Yes, I slept there
          </button>
          <button
            type="button"
            onClick={() => answer(false)}
            className="flex-1 rounded-full border-2 border-[var(--text)] px-8 py-4 font-[family-name:var(--font-display)] text-lg font-black sm:flex-none sm:px-12"
          >
            No
          </button>
        </div>
      )}
      {phase === "ask" && !tw.done && <div className="mt-6 min-h-16" aria-hidden />}

      {phase === "result" && (
        <section className="rise-in mt-6" aria-live="polite">
          <div className="flex items-start gap-4">
            {lastAnswer && current.country ? (
              <span className="stamp-slam inline-block rounded-lg border-4 border-[var(--mint)] px-3 py-1.5 font-[family-name:var(--font-display)] text-lg font-black tracking-wider text-[var(--mint)]">
                APPROVED
              </span>
            ) : lastAnswer && !current.country ? (
              <span className="denied-in inline-block rounded-lg border-4 border-[var(--coral)] px-3 py-1.5 font-[family-name:var(--font-display)] text-lg font-black tracking-wider text-[var(--coral)]">
                ON RECORD
              </span>
            ) : (
              <span className="denied-in inline-block rounded-lg border-4 border-[var(--dim)] px-3 py-1.5 font-[family-name:var(--font-display)] text-lg font-black tracking-wider text-[var(--dim)]">
                DENIED
              </span>
            )}
          </div>
          <p className="mt-4 font-[family-name:var(--font-serif-display)] text-xl italic leading-relaxed">
            “{lastAnswer ? current.yesRoast : current.noRoast}”
          </p>
          <button
            type="button"
            onClick={next}
            className="mt-6 rounded-full bg-[var(--accent)] px-7 py-3.5 font-[family-name:var(--font-display)] text-base font-black text-[var(--on-accent)]"
          >
            {isLast ? "Face the verdict" : "Next country"}
          </button>
        </section>
      )}
    </main>
  );
}

/* --------------------------------- verdict -------------------------------- */

function Verdict({
  result,
  savedId,
  saving,
  saveError,
  onRestart,
}: {
  result: Result;
  savedId: number | null;
  saving: boolean;
  saveError: string;
  onRestart: () => void;
}) {
  const queryClient = useQueryClient();
  const [cardSize, setCardSize] = useState<CardSize>("feed-1080x1350");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");
  const caption = captionFor(result);

  const cardChoice = useMutation({
    mutationFn: (args: { id: number; caption: string; cardSize: CardSize }) => api.saveCardChoice(args),
    onError: () => {},
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["passports"] }),
  });

  const recordChoice = (size: CardSize) => {
    if (savedId) cardChoice.mutate({ id: savedId, caption, cardSize: size });
  };

  const fileName = (size: CardSize) =>
    `stamped-${result.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${size === "feed-1080x1350" ? "feed" : "story"}.png`;

  const makeBlob = (size: CardSize) =>
    renderCardPng({
      name: result.name,
      score: result.score,
      rank: result.rank,
      verdict: result.verdict,
      countries: result.countries,
      size,
    });

  const doDownload = async (size: CardSize) => {
    setBusy(`download-${size}`);
    setNotice("");
    try {
      const blob = await makeBlob(size);
      downloadBlob(blob, fileName(size));
      recordChoice(size);
      setNotice(
        size === "feed-1080x1350"
          ? "Feed card (1080×1350) downloaded. Check your downloads folder — it's a real PNG, Stampwell checked."
          : "Story card (1080×1920) downloaded. Check your downloads folder.",
      );
    } catch {
      setNotice("The card printer jammed. Try again — Stampwell blames you, obviously.");
    } finally {
      setBusy("");
    }
  };

  const doInstagram = async (size: CardSize) => {
    setBusy(`ig-${size}`);
    setNotice("");
    try {
      const blob = await makeBlob(size);
      downloadBlob(blob, fileName(size));
      const copied = await copyText(caption);
      recordChoice(size);
      window.open("https://www.instagram.com/", "_blank", "noopener");
      setNotice(
        copied
          ? "Step 1 done: image downloaded + caption copied. Step 2: in Instagram, create your post/story, pick the downloaded card, and paste the caption. Websites can't post to your Instagram directly — anyone who claims otherwise is lying to you."
          : "Image downloaded and Instagram opened. The caption couldn't be copied automatically — copy it from the box below, then paste it into your post.",
      );
    } catch {
      setNotice("Something jammed. Download the card with the Download button, copy the caption below, and post it manually.");
    } finally {
      setBusy("");
    }
  };

  const doShare = async () => {
    setBusy("share");
    setNotice("");
    try {
      const blob = await makeBlob(cardSize);
      const file = new File([blob], fileName(cardSize), { type: "image/png" });
      const nav = navigator as Navigator & {
        canShare?: (data: { files: File[] }) => boolean;
      };
      if (nav.canShare && nav.canShare({ files: [file] }) && navigator.share) {
        await navigator.share({ files: [file], text: caption, title: "My STAMPED! verdict" });
        recordChoice(cardSize);
        setNotice("Shared. Your shame is now travelling further than you ever have.");
      } else {
        downloadBlob(blob, fileName(cardSize));
        const copied = await copyText(caption);
        recordChoice(cardSize);
        setNotice(
          copied
            ? "This browser can't share image files directly, so: card downloaded + caption copied instead. Paste it wherever you like."
            : "This browser can't share image files directly, so the card was downloaded instead. Copy the caption from the box below.",
        );
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setNotice("");
      } else {
        setNotice("Sharing failed. The Download button still works — Stampwell believes in it, reluctantly.");
      }
    } finally {
      setBusy("");
    }
  };

  const doCopyCaption = async () => {
    const ok = await copyText(caption);
    setNotice(ok ? "Caption copied. Go on, brag accurately." : "Copy failed — select the caption text and copy it the old-fashioned way.");
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <p className="font-[family-name:var(--font-display)] text-sm font-bold uppercase tracking-widest text-[var(--accent)]">
        The verdict is in, {result.name}
      </p>
      <div className="mt-6 flex flex-wrap items-end gap-x-8 gap-y-4">
        <p className="font-[family-name:var(--font-display)] text-8xl font-black leading-none text-[var(--accent)]">
          {result.score}
        </p>
        <div>
          <p className="font-[family-name:var(--font-display)] text-xl font-bold">
            {result.score === 1 ? "country" : "countries"} slept in
          </p>
          <p className="mt-1 inline-block rounded-full bg-[var(--purple)] px-3.5 py-1.5 font-[family-name:var(--font-display)] text-sm font-bold text-white">
            Rank: {result.rank}
          </p>
          <p className="mt-2 text-sm text-[var(--dim)]">
            {result.score > 5
              ? "You beat Abi's 5. He has been notified and is pretending to be fine."
              : result.score === 5
                ? "Dead level with Abi's 5. Nobody wins. Stampwell loves this outcome."
                : `Abi scored 5. You scored ${result.score}. He's not gloating, but his passport is.`}
          </p>
        </div>
      </div>

      <blockquote className="mt-8 border-l-4 border-[var(--accent)] pl-5 font-[family-name:var(--font-serif-display)] text-2xl font-bold italic leading-snug">
        “{result.verdict}”
      </blockquote>
      <p className="mt-3 text-sm font-semibold text-[var(--dim)]">— Officer Stampwell, stamping without remorse</p>

      {saving && <p className="mt-6 text-sm text-[var(--dim)]">Filing your passport on the board…</p>}
      {savedId && (
        <p className="mt-6 text-sm font-semibold text-[var(--mint)]">
          Filed. Your passport is on the board of judgement, permanently.
        </p>
      )}
      {saveError && (
        <p role="alert" className="mt-6 text-sm font-medium text-[var(--accent)]">{saveError}</p>
      )}

      {/* Evidence */}
      <section className="mt-10" aria-label="Evidence breakdown">
        <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">Evidence on file</h2>
        {result.countries.length === 0 && (
          <p className="mt-3 text-[var(--dim)]">No stamps. The file is empty, like the passport. And the travel history.</p>
        )}
        <ul className="mt-4 space-y-2.5">
          {result.countries.map((c) => (
            <li key={c} className="flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
              <span className="inline-block -rotate-6 rounded border-2 border-[var(--mint)] px-2 py-0.5 font-[family-name:var(--font-display)] text-xs font-black tracking-wider text-[var(--mint)]">
                STAMPED
              </span>
              <span className="font-[family-name:var(--font-display)] font-bold">
                {FLAGS[c]} {c}
              </span>
              <span className="ml-auto text-xs font-semibold text-[var(--dim)]">
                {result.igCountries.includes(c) ? "Detected via Instagram" : "Confessed under interrogation"}
              </span>
            </li>
          ))}
          {result.badges.map((b) => (
            <li key={b} className="flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
              <span className="inline-block rotate-3 rounded border-2 border-[var(--coral)] px-2 py-0.5 font-[family-name:var(--font-display)] text-xs font-black tracking-wider text-[var(--coral)]">
                ON RECORD
              </span>
              <span className="font-[family-name:var(--font-display)] font-bold capitalize">{b}</span>
              <span className="ml-auto text-xs font-semibold text-[var(--dim)]">Not a country. Not a stamp.</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Brag card + sharing */}
      <section className="mt-12" aria-label="Share your verdict">
        <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">Your brag card</h2>
        <p className="mt-2 text-sm text-[var(--dim)]">
          A proper image file of your verdict, rendered at real Instagram sizes. Download it,
          share it, dare people to beat you.
        </p>

        {/* Card preview (visual only — the PNG is rendered on canvas at full size) */}
        <div className="mt-5 overflow-hidden rounded-2xl bg-[#17141f] text-white shadow-lg">
          <div className="flex items-center justify-between bg-[#e8367f] px-5 py-3">
            <span className="font-[family-name:var(--font-display)] text-xl font-black">STAMPED!</span>
            <span className="font-[family-name:var(--font-display)] text-xs font-bold tracking-wider">OFFICIAL VERDICT</span>
          </div>
          <div className="px-5 py-5">
            <p className="text-xs font-bold tracking-widest text-[#a49fc0]">PASSPORT OF</p>
            <p className="mt-1 font-[family-name:var(--font-display)] text-2xl font-black uppercase">{result.name}</p>
            <div className="mt-4 flex items-center gap-4">
              <span className="font-[family-name:var(--font-display)] text-7xl font-black text-[#e8367f]">{result.score}</span>
              <div className="font-[family-name:var(--font-display)] text-sm font-bold leading-snug">
                {result.score === 1 ? "COUNTRY" : "COUNTRIES"}<br />SLEPT IN
              </div>
              <span className="ml-auto rounded-full bg-[#7c3aed] px-3 py-1.5 text-center font-[family-name:var(--font-display)] text-xs font-bold">
                {result.rank}
              </span>
            </div>
            <p className="mt-4 text-sm text-[#d9d4ee]">
              {result.countries.length > 0
                ? result.countries.map((c) => `${FLAGS[c] ?? ""} ${c}`).join("  ·  ")
                : "No stamps. None."}
            </p>
            <p className="mt-4 font-[family-name:var(--font-serif-display)] text-base italic text-[#f2effa]">“{result.verdict}”</p>
          </div>
          <div className="bg-[#0284c7] px-5 py-3 font-[family-name:var(--font-display)] text-lg font-black">
            BEAT MY {result.score} — BET YOU CAN'T
          </div>
        </div>

        {/* Size picker */}
        <div className="mt-6 flex flex-wrap gap-3" role="group" aria-label="Card size">
          {(
            [
              { size: "feed-1080x1350", label: "Feed · 1080×1350 (4:5)" },
              { size: "story-1080x1920", label: "Story · 1080×1920 (9:16)" },
            ] as { size: CardSize; label: string }[]
          ).map((opt) => (
            <button
              key={opt.size}
              type="button"
              aria-pressed={cardSize === opt.size}
              onClick={() => setCardSize(opt.size)}
              className={`rounded-full px-5 py-2.5 font-[family-name:var(--font-display)] text-sm font-bold ${
                cardSize === opt.size
                  ? "bg-[var(--text)] text-[var(--bg)]"
                  : "border-2 border-[var(--border)] bg-[var(--surface)]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busy !== ""}
            onClick={() => void doDownload(cardSize)}
            className="rounded-full bg-[var(--accent)] px-6 py-3.5 font-[family-name:var(--font-display)] text-sm font-black text-[var(--on-accent)] disabled:opacity-60"
          >
            {busy === `download-${cardSize}` ? "Rendering…" : "Download PNG"}
          </button>
          <button
            type="button"
            disabled={busy !== ""}
            onClick={() => void doShare()}
            className="rounded-full border-2 border-[var(--text)] px-6 py-3.5 font-[family-name:var(--font-display)] text-sm font-black disabled:opacity-60"
          >
            {busy === "share" ? "Preparing…" : "Share…"}
          </button>
        </div>

        {/* Instagram options — honest two-step flow */}
        <div className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <h3 className="font-[family-name:var(--font-display)] text-base font-bold">Post it on Instagram</h3>
          <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
            Honest version: no website can post directly to your Instagram. So each button below
            does the real two steps — <strong className="text-[var(--text)]">1)</strong> downloads the
            correctly-sized card and copies your caption, <strong className="text-[var(--text)]">2)</strong> opens
            Instagram so you just create the post, pick the card, and paste.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busy !== ""}
              onClick={() => void doInstagram("feed-1080x1350")}
              className="rounded-full bg-[var(--purple)] px-6 py-3 font-[family-name:var(--font-display)] text-sm font-bold text-white disabled:opacity-60"
            >
              {busy === "ig-feed-1080x1350" ? "Preparing…" : "Post to Instagram Feed"}
            </button>
            <button
              type="button"
              disabled={busy !== ""}
              onClick={() => void doInstagram("story-1080x1920")}
              className="rounded-full bg-[var(--sky)] px-6 py-3 font-[family-name:var(--font-display)] text-sm font-bold text-white disabled:opacity-60"
            >
              {busy === "ig-story-1080x1920" ? "Preparing…" : "Post to Instagram Story"}
            </button>
          </div>
          <div className="mt-5">
            <label className="block text-sm font-semibold" htmlFor="caption-box">Your caption (copied automatically by the buttons above)</label>
            <textarea
              id="caption-box"
              {...FIELDS.saveCardChoice.caption}
              readOnly
              value={caption}
              rows={4}
              className="mt-2 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-3 text-sm leading-relaxed"
            />
            <button
              type="button"
              onClick={() => void doCopyCaption()}
              className="mt-3 rounded-full border-2 border-[var(--border)] px-5 py-2.5 font-[family-name:var(--font-display)] text-sm font-bold"
            >
              Copy caption
            </button>
          </div>
        </div>

        {notice && (
          <p role="status" className="mt-5 rounded-2xl bg-[var(--surface-alt)] px-4 py-3 text-sm font-medium leading-relaxed">
            {notice}
          </p>
        )}

        <button
          type="button"
          onClick={onRestart}
          className="mt-10 py-3 font-[family-name:var(--font-display)] text-sm font-bold text-[var(--sky)]"
        >
          ← Judge another victim
        </button>
      </section>
    </main>
  );
}
