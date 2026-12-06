import { Link, useParams } from "react-router-dom";
import cases from "@/data/cases.json";
import { useSEO } from "@/components/SEO";
import { trackEvent } from "@/lib/analytics";

const base="https://www.kldstone.com";
const path=(slug:string)=>"/engineering-cases/"+slug;
export default function EngineeringCases(){
  const {slug}=useParams();
  const item=cases.find(c=>c.slug===slug);
  const detail=!!slug;
  const title=item?.title || (detail?"Case not found":"Stone engineering studies and workshop evidence");
  const description=item?.description || "Explore KLD Stone's documented stone pattern studies, workshop imagery and clearly labelled digital design concepts, with practical guidance for custom fabrication inquiries.";
  useSEO({title,description,noIndex:detail&&!item,ogImage:item?base+item.hero:undefined,
    jsonLd:item?{"@context":"https://schema.org","@type":"Article","headline":item.title,"description":item.description,"image":item.sections.flatMap(s=>s.images.map(i=>base+i.src)),"author":{"@id":base+"/#organization"},"publisher":{"@id":base+"/#organization"},"mainEntityOfPage":base+path(item.slug),"inLanguage":"en","about":{"@type":"Thing","name":"Custom geometric stone waterjet inlay"}}
    :!detail?{"@context":"https://schema.org","@type":"CollectionPage","name":title,"description":description,"url":base+"/engineering-cases","mainEntity":{"@type":"ItemList","itemListElement":cases.map((c,i)=>({"@type":"ListItem","position":i+1,"url":base+path(c.slug),"name":c.title}))}}:undefined});
  if(detail&&!item)return <section className="max-w-[900px] mx-auto px-6 py-20"><h1 className="text-3xl font-bold">Case not found</h1><Link to="/engineering-cases">Browse engineering studies</Link></section>;
  if(!item)return <div className="bg-[#fbfaf7]">
    <section className="max-w-[1160px] mx-auto px-6 pt-20 pb-12"><span className="text-xs tracking-[.18em] text-[#176c35] font-bold">KLD STONE / DESIGN & FABRICATION</span><h1 className="text-[clamp(2rem,4vw,3.5rem)] font-semibold mt-5 mb-5">Stone engineering studies</h1><p className="max-w-3xl text-[#555] text-lg leading-relaxed">Real workshop evidence, reconstructed geometry and architectural design concepts, clearly distinguished. Explore what each study can tell you before ordering custom stonework.</p></section>
    <section className="max-w-[1160px] mx-auto px-6 pb-20 grid gap-8 md:grid-cols-2">{cases.map(c=><Link key={c.slug} to={path(c.slug)} className="block group bg-white border border-black/10 overflow-hidden"><img src={c.hero} alt="Original workshop stone pattern detail" className="w-full aspect-[4/3] object-cover"/><div className="p-7"><span className="text-xs font-semibold text-[#176c35]">{c.label} · {c.kind}</span><h2 className="text-2xl font-semibold mt-3 mb-3">{c.title}</h2><p className="text-[#555] leading-relaxed">{c.description}</p><p className="mt-6 underline underline-offset-4">Explore the study</p></div></Link>)}</section>
  </div>;
  const quote="/contact?"+new URLSearchParams({products:item.label+" — "+item.title}).toString();
  return <article className="bg-[#fbfaf7] text-[#292824]">
    <section className="max-w-[1160px] mx-auto px-6 py-12 md:py-20 grid md:grid-cols-2 gap-10 items-center">
      <div><Link to="/engineering-cases" className="text-sm underline underline-offset-4">Engineering studies</Link><p className="text-xs font-bold tracking-[.15em] text-[#176c35] mt-8">{item.label.toUpperCase()} / GEOMETRIC STONE INLAY</p><h1 className="text-[clamp(2rem,4vw,3.4rem)] leading-[1.15] font-semibold mt-4 mb-5">{item.title}</h1><p className="font-semibold border-l-4 border-[#176c35] pl-4 mb-6">{item.kind}</p><p className="text-[#555] leading-relaxed">{item.intro}</p><Link to={quote} onClick={()=>trackEvent("case_quote_click",{case_slug:item.slug})} className="inline-block bg-[#176c35] text-white mt-7 px-6 py-3 font-semibold">Request a quote for a similar design</Link></div>
      <figure><img src={item.hero} alt="Original workshop footage of Pattern 57" className="w-full max-h-[620px] object-contain bg-[#e8e4db]" fetchPriority="high"/><figcaption className="mt-2 text-sm text-[#666]">Physical sample · original workshop footage</figcaption></figure>
    </section>
    <div className="max-w-[1160px] mx-auto px-6 pb-16">
    {item.sections.map(s=><section key={s.heading} className="border-t border-black/15 py-10"><h2 className="text-[clamp(1.5rem,3vw,2.1rem)] font-semibold mb-4">{s.heading}</h2><p className="max-w-4xl text-[#555] leading-relaxed mb-7">{s.text}</p><div className={s.images.length>1?"grid gap-5 sm:grid-cols-3":"grid gap-5 max-w-xl"}>{s.images.map(im=><figure key={im.src} className="bg-white border border-black/10"><img src={im.src} alt={im.alt} className="w-full aspect-[4/5] object-contain bg-[#e8e4db]" loading="lazy" decoding="async"/><figcaption className="p-4"><span className="text-xs uppercase font-bold tracking-wide text-[#176c35]">{im.kind}</span><p className="mt-2 text-sm leading-relaxed">{im.caption}</p></figcaption></figure>)}</div></section>)}
    <section className="bg-[#f0ede5] p-6 md:p-10 mt-5"><h2 className="text-2xl font-semibold mb-5">What to send for a custom floor quotation</h2><ol className="list-decimal pl-6 space-y-3 text-[#555] leading-relaxed">{item.buyerChecklist.map(q=><li key={q}>{q}</li>)}</ol><Link to={quote} onClick={()=>trackEvent("case_quote_click",{case_slug:item.slug})} className="inline-block mt-7 bg-[#176c35] text-white px-6 py-3 font-semibold">Send your project requirements</Link></section>
    <section className="py-12"><h2 className="text-2xl font-semibold mb-6">Buyer questions</h2>{item.faq.map(q=><div className="border-t border-black/15 py-5" key={q.q}><h3 className="font-semibold mb-2">{q.q}</h3><p className="leading-relaxed text-[#555]">{q.a}</p></div>)}</section>
    <section className="border-t border-black/15 pt-8"><h2 className="text-xl font-semibold mb-4">Related resources</h2><div className="flex flex-wrap gap-6 underline underline-offset-4"><Link to="/collections/mosaic">Waterjet medallion collection</Link><Link to="/craftsmanship">Factory processes</Link><Link to="/custom">Custom fabrication</Link><Link to="/quality">Quality review</Link><Link to="/contact">Contact KLD Stone</Link></div></section>
    </div>
  </article>;
}
