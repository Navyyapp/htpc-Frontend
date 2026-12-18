import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, BatteryCharging, Bell, CheckCircle2, CreditCard, History,
  Mail, Menu, Phone, ShieldCheck, Smartphone, Sun, UserPlus, X, Zap
} from 'lucide-react';

import './HomePage.css';

const phone = import.meta.env.VITE_CONTACT_PHONE;
const email = import.meta.env.VITE_CONTACT_EMAIL;

const features = [
  { icon: Sun, title: 'Solar powered lighting', text: 'Street lights powered by solar energy, with a battery to keep them shining at night.' },
  { icon: CreditCard, title: 'Pay securely online', text: 'Pay by UPI, cards, netbanking or wallets through Razorpay checkout.' },
  { icon: History, title: 'Payment history', text: 'Every payment is recorded in your account so you can check it any time.' },
  { icon: Bell, title: 'Monthly reminders', text: 'A reminder is sent to your registered email when your monthly payment is due.' }
];

const steps = [
  { icon: UserPlus, title: 'Create your account', text: 'Register with your name, mobile number and email. Confirm with a one-time password.' },
  { icon: CreditCard, title: 'Pay the first-year advance', text: 'Complete the first-year payment to activate your monthly payment cycle.' },
  { icon: CheckCircle2, title: 'Pay monthly, stay up to date', text: 'Pay your monthly amount when due and watch your status on the dashboard.' }
];

export default function HomePage() {
  const [open, setOpen] = useState(false);
  const loggedIn = Boolean(localStorage.getItem('hptc_token'));
  const close = () => setOpen(false);

  return (
    <div className="home">
      <header className="home-nav">
        <div className="home-nav-inner">
          <a href="#top" className="home-logo" onClick={close}>
            <img src="/hptc-logo.png" alt="Hoshang Patel Techcenter" />
          </a>

          <nav className={`home-links ${open ? 'open' : ''}`} aria-label="Main">
            <a href="#features" onClick={close}>Features</a>
            <a href="#how" onClick={close}>How it works</a>
            <a href="#plans" onClick={close}>Plans</a>
            {(phone || email) && <a href="#contact" onClick={close}>Contact</a>}
            <div className="home-links-actions">
              {loggedIn ? (
                <Link to="/dashboard" className="btn btn-primary" onClick={close}>Open dashboard</Link>
              ) : (
                <>
                  <Link to="/login" className="btn btn-ghost" onClick={close}>Login</Link>
                  <Link to="/signup" className="btn btn-primary" onClick={close}>Create account</Link>
                </>
              )}
            </div>
          </nav>

          <button className="home-menu-btn" onClick={() => setOpen((v) => !v)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}>
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </header>

      <main id="top">
        {/* HERO */}
        <section className="hero">
          <div className="hero-copy">
            <span className="kicker"><Sun size={15} /> HPTC SOLAR CUSTOMER PORTAL</span>
            <h1>Solar street lighting, <span>simple payments.</span></h1>
            <p>
              View your solar street light, pay securely online and keep track of every
              payment, all from one easy customer portal by Hoshang Patel Techcenter.
            </p>
            <div className="hero-actions">
              <Link to={loggedIn ? '/dashboard' : '/signup'} className="btn btn-primary btn-lg">
                {loggedIn ? 'Open dashboard' : 'Get started'} <ArrowRight size={18} />
              </Link>
              {!loggedIn && <Link to="/login" className="btn btn-outline btn-lg">Login</Link>}
            </div>
            <ul className="hero-points">
              <li><ShieldCheck size={16} /> OTP-protected login</li>
              <li><ShieldCheck size={16} /> Razorpay secure checkout</li>
            </ul>
          </div>

          <div className="hero-card" aria-hidden="true">
            <div className="hero-card-top">
              <div className="hero-card-icon"><Sun size={26} /></div>
              <div><small>YOUR SOLAR LIGHT</small><strong>HPTC Solar LED Street Light</strong></div>
            </div>
            <div className="hero-stats">
              <div><Zap size={16} /><span>Solar powered</span></div>
              <div><BatteryCharging size={16} /><span>Battery backed</span></div>
              <div><Smartphone size={16} /><span>UPI &amp; cards</span></div>
            </div>
            <div className="hero-price">
              <div><small>First-year advance</small><strong>₹2,400</strong></div>
              <div><small>Then every month</small><strong>₹200</strong></div>
            </div>
          </div>
        </section>

        {/* FEATURES */}
        <section id="features" className="section">
          <div className="section-head">
            <span className="kicker">WHY THE PORTAL</span>
            <h2>Everything for your solar light account</h2>
          </div>
          <div className="feature-grid">
            {features.map(({ icon: Icon, title, text }) => (
              <article className="feature-card" key={title}>
                <div className="feature-icon"><Icon size={22} /></div>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="how" className="section section-tint">
          <div className="section-head">
            <span className="kicker">HOW IT WORKS</span>
            <h2>Three easy steps</h2>
          </div>
          <ol className="steps">
            {steps.map(({ icon: Icon, title, text }, i) => (
              <li className="step" key={title}>
                <span className="step-num">{i + 1}</span>
                <div className="step-icon"><Icon size={20} /></div>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* PLANS */}
        <section id="plans" className="section">
          <div className="section-head">
            <span className="kicker">PAYMENT PLAN</span>
            <h2>Clear, simple pricing</h2>
          </div>
          <div className="plan-grid">
            <article className="plan-card">
              <h3>First-year advance</h3>
              <div className="plan-price">₹2,400<span> one time</span></div>
              <p>Pay once to activate your account and start your monthly payment cycle.</p>
              <ul>
                <li><CheckCircle2 size={16} /> Pay by UPI, card, netbanking or wallet</li>
                <li><CheckCircle2 size={16} /> Instant confirmation in your history</li>
              </ul>
            </article>
            <article className="plan-card featured">
              <span className="plan-tag">Monthly</span>
              <h3>Monthly service</h3>
              <div className="plan-price">₹200<span> / month</span></div>
              <p>A small monthly payment keeps your solar street light service active.</p>
              <ul>
                <li><CheckCircle2 size={16} /> Reminder when your payment is due</li>
                <li><CheckCircle2 size={16} /> Due date always visible on your dashboard</li>
              </ul>
            </article>
          </div>
        </section>

        {/* CTA */}
        <section className="section cta-wrap">
          <div className="cta">
            <h2>Ready to manage your account?</h2>
            <p>Login with your registered mobile number, or create a new account in a minute.</p>
            <div className="hero-actions center">
              <Link to={loggedIn ? '/dashboard' : '/login'} className="btn btn-white btn-lg">
                {loggedIn ? 'Open dashboard' : 'Login'}
              </Link>
              {!loggedIn && <Link to="/signup" className="btn btn-line-white btn-lg">Create account</Link>}
            </div>
          </div>
        </section>

        {/* CONTACT (only shown when set in .env) */}
        {(phone || email) && (
          <section id="contact" className="section">
            <div className="section-head">
              <span className="kicker">CONTACT</span>
              <h2>Need help?</h2>
            </div>
            <div className="contact-row">
              {phone && <a href={`tel:${phone.replace(/\s/g, '')}`} className="contact-card"><Phone size={20} /> {phone}</a>}
              {email && <a href={`mailto:${email}`} className="contact-card"><Mail size={20} /> {email}</a>}
            </div>
          </section>
        )}
      </main>

      <footer className="home-footer">
        <img src="/hptc-logo.png" alt="" />
        <p>&copy; {new Date().getFullYear()} Hoshang Patel Techcenter. All rights reserved.</p>
      </footer>
    </div>
  );
}
