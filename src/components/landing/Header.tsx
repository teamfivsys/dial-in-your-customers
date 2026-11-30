import { useState } from "react";
import { Menu, X, ArrowUpRight, Facebook } from "lucide-react";
import InstagramIcon from "@/components/landing/InstagramIcon";
import "@/styles/kdial-refresh.css";

export default function Header() {
  const [open, setOpen] = useState(false);
  return <header className="kd-header">
    <a className="kd-skip" href="#main-content">Skip to content</a>
    <div className="kd-wrap kd-header-inner">
      <a href="/" aria-label="KDial home" className="kd-logo"><img src="/kdial-logo.png" width="140" height="47" alt="KDial" /></a>
      <button type="button" className="kd-menu" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} aria-controls="main-navigation" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      <nav id="main-navigation" className={open ? "kd-nav is-open" : "kd-nav"} aria-label="Main navigation">
        <a href="/directory">Directory</a><a href="/submit-business">List your business</a><a href="/#faq">Questions</a><a href="/blog">Blog</a><span className="kd-socials"><a href="https://www.instagram.com/kdial.in" target="_blank" rel="noopener noreferrer" aria-label="KDial on Instagram"><InstagramIcon size={17}/></a><a href="https://www.facebook.com/kdial.in" target="_blank" rel="noopener noreferrer" aria-label="KDial on Facebook"><Facebook size={16}/></a></span><a className="kd-nav-cta" href="/submit-business">List your business <ArrowUpRight size={16}/></a>
      </nav>
    </div>
  </header>;
}
