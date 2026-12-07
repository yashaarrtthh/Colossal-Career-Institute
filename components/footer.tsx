import Link from "next/link";
import { ArrowUpRight, Instagram, Youtube, MapPin, Phone, Clock, Linkedin } from "lucide-react";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div className="footer-brand-block">
          <Link href="/" className="brand brand-footer">
            <span className="brand-mark"><span>CCI</span></span>
            <span className="brand-copy"><strong>COLOSSAL</strong><small>CAREER INSTITUTE</small></span>
          </Link>
          <p>Focused preparation. Stronger concepts. A more confident path towards your next big goal.</p>
          <div className="social-row">
            <a href="https://www.youtube.com/@CCI-kota" target="_blank" rel="noreferrer" aria-label="CCI on YouTube"><Youtube size={18} /></a>
            <a href="https://www.instagram.com/colossalcareerinstitutekota/" target="_blank" rel="noreferrer" aria-label="CCI on Instagram"><Instagram size={18} /></a><a href="https://in.linkedin.com/in/vishal-kumar-maurya-656062423" target="_blank" rel="noreferrer" aria-label="CCI founder on LinkedIn"><Linkedin size={18} /></a>
          </div>
        </div>
        <div className="footer-links"><h3>Explore</h3><Link href="/courses">All courses</Link><Link href="/jee">IIT-JEE</Link><Link href="/neet">NEET UG</Link><Link href="/foundation">Foundation</Link><Link href="/results">Results</Link></div>
        <div className="footer-links"><h3>CCI</h3><Link href="/about">About us</Link><Link href="/faculty">Faculty</Link><Link href="/contact">Contact</Link><Link href="/admissions">Admissions</Link><Link href="/login">Student portal</Link></div>
        <div className="footer-contact"><h3>Find us in Kota</h3>
          <p><MapPin size={17} /> 412, New Rajeev Gandhi Nagar, Instrumentation Limited Colony, Kota, Rajasthan 324005</p>
          <p><Phone size={17} /> <a href="tel:+918279292517">+91 82792 92517</a></p>
          <p><Clock size={17} /> Every day · 7:00 AM – 10:00 PM</p>
          <a className="footer-map" href="https://www.google.com/maps/search/?api=1&query=412+New+Rajeev+Gandhi+Nagar+Kota+Rajasthan" target="_blank" rel="noreferrer">Get directions <ArrowUpRight size={15} /></a>
        </div>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} Colossal Career Institute. All rights reserved.</span><div><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></div><span className="footer-made">Made for ambitious minds.</span></div>
    </footer>
  );
}
