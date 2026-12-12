import { listSessions, fetchJson } from "@/lib/store";

export const dynamic = "force-dynamic";

interface Meta { tester: string; dogName: string; scene: string; sceneTitle: string; createdAt: string }
interface Rev { verdict: string; issues: string[] }
interface Fb { likeness: number; funny: number; room: number; faults: string; wouldHang: boolean; wouldPay: string }

export default async function Results({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  const want = process.env.ADMIN_CODE;
  if (!want || (code || "").trim().toLowerCase() !== want.trim().toLowerCase()) {
    return <main><h1>Results</h1><p>Add <code>?code=YOUR_ADMIN_CODE</code> to the address.</p></main>;
  }
  const sessions = await listSessions();
  const rows: { s: typeof sessions[0]; meta: Meta | null; vs: { v: number; img: string; rev: Rev | null; fb: Fb | null }[] }[] = [];
  for (const s of sessions) {
    const meta = s.files["meta.json"] ? await fetchJson<Meta>(s.files["meta.json"]) : null;
    const vs = [];
    for (const v of [1, 2, 3, 4]) {
      const img = s.files[`v${v}.jpg`];
      if (!img) continue;
      vs.push({
        v, img,
        rev: s.files[`v${v}.review.json`] ? await fetchJson<Rev>(s.files[`v${v}.review.json`]) : null,
        fb: s.files[`v${v}.feedback.json`] ? await fetchJson<Fb>(s.files[`v${v}.feedback.json`]) : null,
      });
    }
    rows.push({ s, meta, vs });
  }
  const all = rows.flatMap((r) => r.vs);
  const scored = all.filter((x) => x.fb);
  const avg = (k: keyof Fb) => scored.length ? (scored.reduce((a, x) => a + Number(x.fb![k]), 0) / scored.length).toFixed(1) : "–";
  const agree = scored.filter((x) => x.rev && x.rev.verdict !== "ERROR");
  const humanOk = (f: Fb) => f.likeness >= 4 && !f.faults.trim();
  const agreeN = agree.filter((x) => (x.rev!.verdict === "PASS") === humanOk(x.fb!)).length;

  return (
    <main style={{ maxWidth: 1100 }}>
      <h1>Family test results</h1>
      <div className="card">
        <p><b>{all.length}</b> images generated, <b>{scored.length}</b> scored by a person.</p>
        <p>Average likeness <b>{avg("likeness")}</b>, funny <b>{avg("funny")}</b>, room <b>{avg("room")}</b> (out of 5).</p>
        <p>Would hang it: <b>{scored.filter((x) => x.fb!.wouldHang).length}</b>. Would pay: yes <b>{scored.filter((x) => x.fb!.wouldPay === "yes").length}</b>, maybe <b>{scored.filter((x) => x.fb!.wouldPay === "maybe").length}</b>, no <b>{scored.filter((x) => x.fb!.wouldPay === "no").length}</b>.</p>
        <p>Opus QC agreed with the person on <b>{agreeN}/{agree.length}</b> images (person &quot;OK&quot; = likeness 4+ and no faults written).</p>
      </div>
      <table>
        <thead><tr><th>When</th><th>Tester / dog</th><th>Scene</th><th>Image</th><th>Opus QC (hidden from tester)</th><th>Tester scores</th></tr></thead>
        <tbody>
          {rows.map((r) => r.vs.map((x, i) => (
            <tr key={r.s.id + x.v}>
              {i === 0 && <td rowSpan={r.vs.length}>{(r.meta?.createdAt || r.s.uploadedAt).slice(0, 16).replace("T", " ")}<br /><a href={r.s.files["room.jpg"]} target="_blank">room</a> · <a href={r.s.files["pet.jpg"]} target="_blank">dog</a> · <a href={r.s.files["prompt.txt"]} target="_blank">prompt</a></td>}
              {i === 0 && <td rowSpan={r.vs.length}>{r.meta?.tester}<br /><b>{r.meta?.dogName}</b></td>}
              {i === 0 && <td rowSpan={r.vs.length}>{r.meta?.sceneTitle}</td>}
              <td><a href={x.img} target="_blank"><img className="thumb" src={x.img} alt="" /></a><span className="mute">v{x.v}</span></td>
              <td>{x.rev ? <><span className={"pill " + x.rev.verdict}>{x.rev.verdict}</span><br /><span className="mute">{x.rev.issues?.join("; ")}</span></> : <span className="pill none">pending</span>}</td>
              <td>{x.fb ? <>Likeness {x.fb.likeness} · Funny {x.fb.funny} · Room {x.fb.room}<br />Hang: {x.fb.wouldHang ? "yes" : "no"} · Pay: {x.fb.wouldPay}<br /><span className="mute">{x.fb.faults}</span></> : <span className="mute">not yet</span>}</td>
            </tr>
          )))}
        </tbody>
      </table>
    </main>
  );
}
