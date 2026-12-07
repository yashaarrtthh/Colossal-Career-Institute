"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Menu, X, ChevronDown } from "lucide-react";

const navItems = [
  { label: "Courses", href: "/courses" },
  { label: "JEE", href: "/jee" },
  { label: "NEET", href: "/neet" },
  { label: "Foundation", href: "/foundation" },
  { label: "Results", href: "/results" },
  { label: "Faculty", href: "/faculty" },
  { label: "About", href: "/about" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  return (
    <header className="site-header">
      <div className="nav-wrap">
        <Link href="/" className="brand" aria-label="CCI home" onClick={() => setOpen(false)}>
          <span className="brand-mark"><span>CCI</span></span>
          <span className="brand-copy"><strong>COLOSSAL</strong><small>CAREER INSTITUTE</small></span>
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {navItems.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}
          <Link href="/contact">Contact</Link>
        </nav>
        <div className="nav-actions">
          <Link className="nav-login" href="/login">Student login <ChevronDown size={14} /></Link>
          <Link className="button button-nav" href="/admissions">Apply for admission <ArrowUpRight size={16} /></Link>
        </div>
        <button className="mobile-toggle" onClick={() => setOpen(!open)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}>
          {open ? <X /> : <Menu />}
        </button>
      </div>
      {open && <nav className="mobile-nav" aria-label="Mobile navigation">
        {navItems.map((item) => <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>{item.label}</Link>)}
        <Link href="/contact" onClick={() => setOpen(false)}>Contact</Link>
        <Link href="/login" onClick={() => setOpen(false)}>Student login</Link>
        <Link className="button button-primary" href="/admissions" onClick={() => setOpen(false)}>Apply for admission <ArrowUpRight size={16} /></Link>
      </nav>}
    </header>
  );
}
