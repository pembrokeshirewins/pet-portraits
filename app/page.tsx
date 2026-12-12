"use client";
import { useEffect, useMemo, useState } from "react";
import { SCENES, type SceneId } from "@/lib/scenes";

type Stage = "form" | "working" | "results";
interface Variant { v: number; url?: string; error?: string; scored?: boolean }

async function fileToDataUrl(file: File, max = 1600): Promise<string> {
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(file); });
  }
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.88);
}

async function post(path: string, body: unknown) {
  const r = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `${path} failed (${r.status})`);
  return j;
}

function Drop({ label, tip, value, onChange }: { label: string; tip: string; value: string; onChange: (v: string) => void }) {
  const id = useMemo(() => label.replace(/\W/g, ""), [label]);
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <label className="drop" htmlFor={id} style={{ fontWeight: 400 }}>
        {value ? <img src={value} alt="" /> : <span className="mute">Tap to choose a photo</span>}
        <span className="mute" style={{ fontSize: 13 }}>{tip}</span>
        <input id={id} type="file" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; if (f) onChange(await fileToDataUrl(f)); }} />
      </label>
    </div>
  );
}

function Stars({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return <div className="stars">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} className={n <= value ? "on" : ""} onClick={() => onChange(n)}>{n}</button>)}</div>;
}

function Score({ sessionId, code, variant, onDone }: { sessionId: string; code: string; variant: Variant; onDone: () => void }) {
  const [likeness, setL] = useState(0), [funny, setF] = useState(0), [room, setR] = useState(0);
  const [faults, setFaults] = useState(""), [hang, setHang] = useState<boolean | null>(null), [pay, setPay] = useState("");
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const ready = likeness && funny && room && hang !== null && pay;
  if (variant.scored) return <p className="mute">Thanks, saved.</p>;
  return (
    <div>
      <label>Does it look like your dog? (1 = not really, 5 = that&apos;s them)</label><Stars value={likeness} onChange={setL} />
      <label>How funny is it? (1 = meh, 5 = laughed out loud)</label><Stars value={funny} onChange={setF} />
      <label>Does it look like your room? (1 = no, 5 = exactly)</label><Stars value={room} onChange={setR} />
      <label>Anything wrong with it? Legs, paws, furniture, odd objects. Be picky.</label>
      <textarea value={faults} onChange={(e) => setFaults(e.target.value)} placeholder="e.g. five legs, the bath has moved, paw goes through the tray" />
      <label>Would you hang this on your wall?</label>
      <div className="row">
        <button type="button" className={hang === true ? "" : "secondary"} onClick={() => setHang(true)}>Yes</button>
        <button type="button" className={hang === false ? "" : "secondary"} onClick={() => setHang(false)}>No</button>
      </div>
      <label>Would you pay £38.99 for this as an A3 print (or £16.99 for the digital file)?</label>
      <div className="row">
        {["yes", "maybe", "no"].map((p) => <button type="button" key={p} className={pay === p ? "" : "secondary"} onClick={() => setPay(p)}>{p[0].toUpperCase() + p.slice(1)}</button>)}
      </div>
      {err && <p className="err">{err}</p>}
      <p style={{ marginTop: 12 }}>
        <button disabled={!ready || busy} onClick={async () => {
          setBusy(true); setErr("");
          try { await post("/api/feedback", { code, id: sessionId, variant: variant.v, likeness, funny, room, faults, wouldHang: hang, wouldPay: pay }); onDone(); }
          catch (e: any) { setErr(e.message); } finally { setBusy(false); }
        }}>{busy ? "Saving…" : "Save my scores"}</button>
      </p>
    </div>
  );
}

export default function Page() {
  const [code, setCode] = useState(""), [tester, setTester] = useState(""), [dogName, setDogName] = useState("");
  const [pet, setPet] = useState(""), [room, setRoom] = useState(""), [scene, setScene] = useState<SceneId | "">("");
  const [stage, setStage] = useState<Stage>("form"), [step, setStep] = useState(0), [err, setErr] = useState("");
  const [sessionId, setSessionId] = useState(""), [variants, setVariants] = useState<Variant[]>([]);
  const sc = SCENES.find((s) => s.id === scene);

  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem("pp") || "{}"); setCode(s.code || ""); setTester(s.tester || ""); setDogName(s.dogName || ""); } catch {}
  }, []);
  useEffect(() => { localStorage.setItem("pp", JSON.stringify({ code, tester, dogName })); }, [code, tester, dogName]);

  const canGo = code && tester && dogName && pet && room && scene;

  async function go() {
    setErr(""); setStage("working"); setStep(1);
    try {
      const { id } = await post("/api/plan", { code, tester, dogName, scene, pet, room });
      setSessionId(id); setStep(2);
      const vs: Variant[] = [{ v: 1 }, { v: 2 }];
      await Promise.all(vs.map(async (x) => {
        try { const r = await post("/api/generate", { code, id, variant: x.v }); x.url = r.url; }
        catch (e: any) { x.error = e.message; }
      }));
      setVariants([...vs]); setStep(3);
      // QC runs in the background; its verdict is stored, not shown, so scores stay independent.
      vs.filter((x) => x.url).forEach((x) => post("/api/review", { code, id, variant: x.v }).catch(() => {}));
      setStage("results");
    } catch (e: any) { setErr(e.message); setStage("form"); }
  }

  function reset() { setStage("form"); setStep(0); setVariants([]); setSessionId(""); setRoom(""); setScene(""); }

  return (
    <main>
      <h1>Pet &amp; Place: family test</h1>
      <p className="mute">Your dog, acting like a person, in your own home. Each go takes about 2 minutes and makes 2 pictures. Please score every picture honestly, even the bad ones. That&apos;s the point of the test.</p>

      {stage === "form" && (
        <form onSubmit={(e) => { e.preventDefault(); go(); }}>
          <div className="card">
            <div className="grid2">
              <div><label>Test code (Adrian gave you this)</label><input type="text" value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="off" /></div>
              <div><label>Your name</label><input type="text" value={tester} onChange={(e) => setTester(e.target.value)} /></div>
            </div>
            <label>Dog&apos;s name</label><input type="text" value={dogName} onChange={(e) => setDogName(e.target.value)} />
          </div>

          <div className="card">
            <h2 style={{ marginTop: 0 }}>1. Pick a scene</h2>
            <div className="grid2">
              {SCENES.map((s) => (
                <button type="button" key={s.id} className={"scene" + (scene === s.id ? " on" : "")} onClick={() => setScene(s.id)}>
                  <b>{s.title}</b><span>Needs a photo of {s.room}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="card">
            <h2 style={{ marginTop: 0 }}>2. Two photos</h2>
            <div className="grid2">
              <Drop label="Your dog" tip="A clear, well-lit photo. Whole dog or head and shoulders, facing the camera, no other pets." value={pet} onChange={setPet} />
              <Drop label={sc ? `Photo of ${sc.room}` : "The room"} tip={sc ? sc.photoTip : "Pick a scene first to see what to photograph."} value={room} onChange={setRoom} />
            </div>
            <p className="mute">Photos are uploaded to a private test store that Adrian can see. They&apos;re only used for this test.</p>
          </div>

          {err && <p className="err">{err}</p>}
          <button type="submit" disabled={!canGo}>Make my pictures</button>
        </form>
      )}

      {stage === "working" && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>Working on {dogName}…</h2>
          <ul className="steps">
            <li className={step > 1 ? "done" : "now"}>{step > 1 ? "✓" : "…"} Studying your photos and writing the brief (about 20 seconds)</li>
            <li className={step > 2 ? "done" : step === 2 ? "now" : ""}>{step > 2 ? "✓" : step === 2 ? "…" : "○"} Painting two versions (about 30 seconds)</li>
            <li className={step > 3 ? "done" : step === 3 ? "now" : ""}>○ Loading</li>
          </ul>
          <p className="mute">Keep this page open.</p>
        </div>
      )}

      {stage === "results" && (
        <div>
          <h2>{sc?.title}: {dogName}</h2>
          {variants.map((x) => (
            <div className="card result" key={x.v}>
              <p className="mute">Version {x.v}</p>
              {x.url ? <img src={x.url} alt={`Version ${x.v}`} /> : <p className="err">This version failed: {x.error}</p>}
              {x.url && <Score sessionId={sessionId} code={code} variant={x} onDone={() => setVariants((vs) => vs.map((y) => (y.v === x.v ? { ...y, scored: true } : y)))} />}
            </div>
          ))}
          <div className="row">
            <button onClick={reset}>Try another scene</button>
            <button className="secondary" onClick={() => { setPet(""); reset(); }}>Different dog</button>
          </div>
          <p className="mute">Tip: long-press an image to save it.</p>
        </div>
      )}
    </main>
  );
}
