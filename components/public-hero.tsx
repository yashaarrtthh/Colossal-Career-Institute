import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export function PublicHero({ eyebrow, title, description, cta = "Talk to our team", href = "/admissions", tag }: { eyebrow: string; title: string; description: string; cta?: string; href?: string; tag?: string }) {
  return <section className="public-hero"><div className="container public-hero-inner"><div>
    <span className="eyebrow eyebrow-light"><i />{eyebrow}</span>
    <h1>{title}</h1><p>{description}</p>
    <div className="public-hero-actions"><Link className="button button-light" href={href}>{cta} <ArrowUpRight size={17} /></Link>{tag && <span className="public-hero-tag">{tag}</span>}</div>
  </div><div className="public-hero-orbit"><div className="orbit-ring orbit-ring-one" /><div className="orbit-ring orbit-ring-two" /><div className="orbit-core"><span>CCI</span><small>KOTA · INDIA</small></div><span className="orbit-note orbit-note-a">JEE / NEET</span><span className="orbit-note orbit-note-b">FOUNDATION</span></div></div></section>;
}
