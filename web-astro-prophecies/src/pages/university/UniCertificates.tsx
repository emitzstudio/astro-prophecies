import { useState } from "react";
import { Link } from "react-router-dom";
import { UniShell, Wrap, BASE, useUniTitle, KindBadge } from "@/components/university/UniShell";
import { PrintableCertificate } from "@/components/university/Certificate";
import { COURSES } from "@/data/university";

export default function UniCertificates() {
  useUniTitle("Sample certificates");
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"all" | "certificate" | "diploma" | "pg-diploma">("all");
  const list = COURSES.filter((c) => kind === "all" || c.kind === kind);
  return (
    <UniShell>
      <section className="uap-mist border-b border-[#7C3AED]/10">
        <Wrap className="py-10">
          <nav className="text-sm text-[#1C1230]/55" aria-label="Breadcrumb"><Link to={BASE} className="hover:text-[#7C3AED]">University</Link> / Sample certificates</nav>
          <h1 className="mt-2 font-display text-5xl font-semibold text-[#1C1230]">Sample certificates</h1>
          <p className="mt-2 max-w-2xl text-[#1C1230]/65">Every course ends with one of these. Type a name to preview it and print any sample on A4 landscape. Real certificates are numbered and issued only after you pass the assessment.</p>
          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end">
            <label className="block w-full max-w-sm text-sm font-semibold text-[#2A1259]">Name on the samples
              <input className="uap-field mt-1.5" value={name} maxLength={40} placeholder="Your full name" onChange={(e) => setName(e.target.value)} />
            </label>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Type">
              {(["all", "certificate", "diploma", "pg-diploma"] as const).map((k) => (
                <button key={k} type="button" className="uap-chip" data-on={kind === k} onClick={() => setKind(k)}>{k === "all" ? "All" : k === "certificate" ? "Certificates" : k === "diploma" ? "Diplomas" : "PG Diplomas"}</button>
              ))}
            </div>
          </div>
        </Wrap>
      </section>
      <Wrap className="grid gap-12 py-12 lg:grid-cols-2">
        {list.map((c) => (
          <article key={c.slug}>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <KindBadge c={c} />
              <Link to={`${BASE}/course/${c.slug}`} className="font-display text-xl font-semibold text-[#1C1230] hover:text-[#7C3AED]">{c.name}</Link>
            </div>
            <PrintableCertificate course={c} name={name.trim() || undefined}>
              <Link to={`${BASE}/course/${c.slug}`} className="text-sm font-bold text-[#7C3AED] hover:underline">View course</Link>
            </PrintableCertificate>
          </article>
        ))}
      </Wrap>
    </UniShell>
  );
}
