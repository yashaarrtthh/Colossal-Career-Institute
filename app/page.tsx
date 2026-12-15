import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, BookOpenCheck, BrainCircuit, Clock3, GraduationCap, MessageCircle, MonitorPlay, Play, ShieldCheck, Sparkles, Target, MapPin } from "lucide-react";
import { courses } from "@/lib/courses";
import { CourseCard } from "@/components/course-card";
import { SectionHeading } from "@/components/section-heading";
import { AdmissionForm } from "@/components/admission-form";
import { Reveal } from "@/components/reveal";

const learningFeatures = [
  { icon: BrainCircuit, title: "Concepts before shortcuts", text: "Understand the why behind every concept, then build speed through deliberate practice." },
  { icon: Target, title: "A clear study rhythm", text: "Bring learning, practice and revision into a more consistent weekly routine." },
  { icon: MessageCircle, title: "Doubts deserve attention", text: "Get a space to ask questions and work through the parts that feel difficult." },
  { icon: BookOpenCheck, title: "Practice with purpose", text: "Use assessments and test series to identify what needs more work." },
];

export default function HomePage() {
  return <>
    <section className="hero-section">
      <div className="hero-glow hero-glow-one" /><div className="hero-glow hero-glow-two" />
      <div className="container hero-grid">
        <div className="hero-copy">
          <span className="eyebrow eyebrow-light"><i />KOTA · RAJASTHAN · INDIA</span>
          <h1>Your ambition deserves a <em>colossal</em> beginning.</h1>
          <p className="hero-lede">Focused preparation, stronger concepts and personal guidance for students aiming higher with IIT-JEE, NEET and Foundation.</p>
          <div className="hero-actions"><Link href="/courses" className="button button-light">Explore courses <ArrowUpRight size={17} /></Link><Link href="/admissions" className="hero-text-link">Book a free counselling session <ArrowRight size={16} /></Link></div>
          <div className="hero-proof"><span className="proof-dot" /><span>Online & offline learning</span><span className="proof-separator">/</span><span>Test series & doubt support</span></div>
        </div>
        <div className="hero-art" aria-label="Colossal Career Institute learning and admissions visual">
          <div className="hero-art-grid" />
          <div className="hero-orbit orbit-large" /><div className="hero-orbit orbit-small" />
          <div className="hero-photo-frame"><Image src="/media/cci-office.webp" alt="Office space at Colossal Career Institute" fill priority sizes="(max-width: 900px) 90vw, 42vw" className="hero-photo" /></div>
          <div className="hero-photo-caption"><span className="caption-line" /><div><small>YOUR NEXT CHAPTER</small><strong>Starts in Kota.</strong></div><ArrowUpRight size={18} /></div>
          <div className="hero-sticker"><Image src="/media/cci-mark.png" alt="CCI emblem" width={48} height={48} /><div><strong>Think big.</strong><small>Begin with CCI.</small></div></div>
          <div className="hero-course-pill"><span className="pill-spark"><Sparkles size={15} /></span><span>JEE <b>·</b> NEET <b>·</b> FOUNDATION</span></div>
          <div className="hero-side-note">PREPARED FOR WHAT&apos;S NEXT</div>
        </div>
      </div>
      <div className="hero-bottom container"><span>01 / A BETTER WAY TO PREPARE</span><span>SCROLL TO EXPLORE <ArrowDownRight size={15} /></span></div>
    </section>

    <section className="intro-strip"><div className="container intro-strip-inner"><div className="intro-mark">CCI<span>®</span></div><p>Big goals are built through <strong>small, consistent wins.</strong> We help students make every learning session count.</p><Link href="/about" className="round-arrow" aria-label="About CCI"><ArrowUpRight size={20} /></Link></div></section>

    <section className="section courses-section" id="courses"><div className="container">
      <div className="section-topline"><SectionHeading eyebrow="FIND YOUR DIRECTION" title="The right preparation for your next step." description="Choose a path that matches your current class, your target and the kind of future you're working towards." /><Link href="/courses" className="inline-link">View all programmes <ArrowUpRight size={16} /></Link></div>
      <div className="course-grid">{courses.map((course, index) => <Reveal key={course.slug} delay={(index % 3) * 0.06}><CourseCard course={course} index={index} /></Reveal>)}</div>
    </div></section>

    <section className="section method-section"><div className="container method-grid">
      <Reveal className="method-intro"><span className="eyebrow"><i />THE CCI APPROACH</span><h2>Progress isn&apos;t a secret. It&apos;s a <em>system.</em></h2><p>We believe better outcomes begin with clarity: understand the concept, practise the method, review the gaps and keep moving.</p><Link href="/about" className="button button-dark">Discover our approach <ArrowUpRight size={17} /></Link><div className="method-note"><span>01—04</span><small>A learning cycle that keeps you moving forward.</small></div></Reveal>
      <div className="method-list">{learningFeatures.map((item, index) => { const Icon = item.icon; return <Reveal key={item.title} delay={index * 0.07}><div className="method-item"><div className="method-item-icon"><Icon size={22} /></div><div><span className="method-number">0{index + 1}</span><h3>{item.title}</h3><p>{item.text}</p></div><ArrowUpRight className="method-arrow" size={18} /></div></Reveal>; })}</div>
    </div></section>

    <section className="section formats-section"><div className="container"><div className="formats-heading"><SectionHeading eyebrow="LEARN YOUR WAY" title="The right support, in the right format." description="Choose a learning mode that works for your schedule and your goals." /></div><div className="formats-grid">
      <Reveal><article className="format-card format-offline"><div className="format-icon"><GraduationCap size={25} /></div><span className="format-label">IN PERSON</span><h3>Learn together.<br />Grow together.</h3><p>Join classes in Kota and build a consistent study routine in a focused learning environment.</p><Link href="/contact" className="format-link">Explore offline classes <ArrowUpRight size={16} /></Link><div className="format-shape shape-classroom">CCI</div></article></Reveal>
      <Reveal delay={0.1}><article className="format-card format-online"><div className="format-icon"><MonitorPlay size={25} /></div><span className="format-label">LEARN ONLINE</span><h3>Your learning.<br />Your space.</h3><p>Stay connected through online classes and flexible access to learning support.</p><Link href="/contact" className="format-link">Ask about online learning <ArrowUpRight size={16} /></Link><div className="online-screen"><div className="screen-top"><span /><span /><span /></div><div className="screen-play"><Play size={20} fill="currentColor" /></div><small>LEARN · REVISE · REPEAT</small></div></article></Reveal>
      <Reveal delay={0.2}><article className="format-card format-practice"><div className="format-icon"><BookOpenCheck size={25} /></div><span className="format-label">PRACTICE & REVIEW</span><h3>Make every<br />attempt count.</h3><p>Test series and doubt-solving sessions help you spot gaps and work on them.</p><Link href="/courses" className="format-link">Explore programmes <ArrowUpRight size={16} /></Link><div className="practice-lines"><span /><span /><span /><span /></div></article></Reveal>
    </div></div></section>

    <section className="section office-section"><div className="container office-grid"><Reveal className="office-image-wrap"><Image src="/media/cci-office.webp" alt="Colossal Career Institute office in Kota" fill sizes="(max-width: 900px) 100vw, 50vw" className="office-image" /><div className="office-image-label"><span>INSIDE CCI</span><strong>A place to begin.</strong></div></Reveal><Reveal className="office-copy"><span className="eyebrow"><i />ROOTED IN KOTA</span><h2>Personal attention. Serious preparation.</h2><p>Colossal Career Institute brings students closer to focused academic support for engineering, medical and foundation pathways.</p><p>Whether you&apos;re joining us in Kota or learning online, the intent stays the same: make concepts clearer, practice more purposeful and progress easier to track.</p><div className="office-info-grid"><div><span className="info-icon"><MapPin size={18} /></span><strong>Kota, Rajasthan</strong><small>412, New Rajeev Gandhi Nagar</small></div><div><span className="info-icon"><Clock3 size={18} /></span><strong>Open every day</strong><small>7:00 AM – 10:00 PM</small></div></div><Link href="/contact" className="button button-dark">Plan a visit <ArrowUpRight size={17} /></Link></Reveal></div></section>

    <section className="section founder-section"><div className="container founder-panel"><div className="founder-symbol"><Image src="/media/cci-mark.png" alt="CCI emblem" width={88} height={88} /></div><div className="founder-main"><span className="eyebrow eyebrow-light"><i />THE PEOPLE BEHIND CCI</span><h2>Built around one belief: every student deserves a serious chance to grow.</h2><p>CCI is led by founder and institute owner Vishal Kumar Maurya. Detailed faculty profiles and subject-wise credentials will be added as they are confirmed by the institute.</p><div className="founder-signature"><strong>Vishal Kumar Maurya</strong><span>Founder · Colossal Career Institute</span><a href="https://in.linkedin.com/in/vishal-kumar-maurya-656062423" target="_blank" rel="noreferrer">Connect on LinkedIn <ArrowUpRight size={13} /></a></div></div><div className="founder-aside"><div className="founder-quote-mark">“</div><p>Ambition needs direction. Consistency gives it momentum.</p><span>THE CCI MINDSET</span></div></div></section>

    <section className="section student-voice-section"><div className="container student-voice-grid"><div><SectionHeading eyebrow="STUDENT VOICES" title="Real journeys. Shared with permission." description="We want this space to reflect authentic student experiences, not made-up success stories." /><div className="voice-note"><ShieldCheck size={19} /><p>Student interviews and testimonials will appear here only after the student and guardian have approved their use.</p></div></div><div className="voice-preview"><div className="voice-preview-art"><div className="voice-play"><Play size={19} fill="currentColor" /></div><div className="voice-preview-label"><span>CCI STORIES</span><strong>Every journey has a beginning.</strong></div></div><div className="voice-preview-bottom"><div><strong>Student interview</strong><span>Awaiting publication consent</span></div><span className="status-chip">PRIVATE PREVIEW</span></div></div></div></section>

    <section className="section admissions-section" id="admissions"><div className="container admissions-grid"><div className="admissions-copy"><span className="eyebrow"><i />YOUR NEXT STEP</span><h2>One conversation can make your next step clearer.</h2><p>Tell us where you are, what you&apos;re aiming for and how you&apos;d like to learn. The CCI team can help you understand the available programme options.</p><div className="admissions-contact"><a href="tel:+918279292517">+91 82792 92517 <ArrowUpRight size={15} /></a><span>Every day · 7 AM – 10 PM</span></div><div className="admissions-poster"><Image src="/media/cci-poster.webp" alt="Colossal Career Institute JEE, NEET and Foundation promotional poster" fill sizes="180px" /></div></div><div className="admissions-form-panel"><div className="form-panel-heading"><div><span className="eyebrow"><i />ADMISSIONS ENQUIRY</span><h3>Let&apos;s get you started.</h3></div><span className="form-step">01 <i>/</i> 01</span></div><AdmissionForm compact /></div></div></section>

    <section className="faq-band"><div className="container faq-band-inner"><div><span className="eyebrow eyebrow-light"><i />NEED A LITTLE CLARITY?</span><h2>Good questions make<br />great beginnings.</h2></div><div className="faq-short"><p>Ask about batch options, course suitability, online classes or a visit to the Kota centre. We’ll help you find the right next step.</p><Link href="/contact" className="button button-light">Talk to CCI <ArrowUpRight size={17} /></Link></div></div></section>
  </>;
}

