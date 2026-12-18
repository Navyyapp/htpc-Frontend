import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import './AuthPages.css';

export default function AuthLayout({ children }) {
  return (
    <div className="auth-layout">
      <main className="auth-main">
        <Link to="/" className="auth-back"><ArrowLeft size={16} /> Back to home</Link>
        <section className="auth-card">{children}</section>
        <footer className="auth-page-footer">
          &copy; {new Date().getFullYear()} Hoshang Patel Techcenter · Secure Customer Portal
        </footer>
      </main>
    </div>
  );
}
