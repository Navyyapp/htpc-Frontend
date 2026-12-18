import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';

import api, { errorMessage } from '../api';
import AuthLayout from './AuthLayout';

const RESEND_SECONDS = 30;

export default function SignupPage() {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtp, setDevOtp] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [emailRequired, setEmailRequired] = useState(false);
  const [otpMode, setOtpMode] = useState('');

  useEffect(() => {
    api.get('/auth/config')
      .then(({ data }) => { setEmailRequired(Boolean(data.emailRequired)); setOtpMode(data.otpMode || ''); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function sendOtp(e) {
    e?.preventDefault();
    if (busy) return;
    setError(''); setMessage('');

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) return setError('Please enter your full name.');
    if (!/^[6-9]\d{9}$/.test(mobile)) return setError('Enter a valid 10-digit Indian mobile number.');
    if ((emailRequired || cleanEmail) && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) return setError('Enter a valid email address.');

    setBusy(true);
    try {
      const { data } = await api.post('/auth/signup/send-otp', { name: cleanName, mobile, email: cleanEmail });
      setOtpSent(true);
      setOtp('');
      setCooldown(RESEND_SECONDS);
      setDevOtp(data.devOtp ? String(data.devOtp) : '');
      setMessage(data.message || 'OTP sent.');
    } catch (err) {
      setError(errorMessage(err, 'Unable to send OTP. Please try again.'));
    } finally {
      setBusy(false);
    }
  }

  async function verify(e) {
    e.preventDefault();
    if (busy) return;
    setError(''); setMessage('');

    if (!/^\d{6}$/.test(otp)) return setError('Enter the 6-digit OTP.');

    setBusy(true);
    try {
      const { data } = await api.post('/auth/signup/verify-otp', { mobile, otp });
      if (!data.token) throw new Error('Authentication token was not received.');
      localStorage.setItem('hptc_token', data.token);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(errorMessage(err, err.message || 'OTP verification failed.'));
    } finally {
      setBusy(false);
    }
  }

  function changeDetails() {
    setOtpSent(false); setOtp(''); setDevOtp('');
    setMessage(''); setError(''); setCooldown(0);
  }

  return (
    <AuthLayout>
      <div className="auth-brand">
        <img src="/hptc-logo.png" alt="Hoshang Patel Techcenter" />
      </div>

      <div className="auth-tabs">
        <Link to="/signup" className="auth-tab active">Create Account</Link>
        <Link to="/login" className="auth-tab">Login</Link>
      </div>

      <div className="auth-heading">
        <h2>Create Your Account</h2>
        <p>Register to see your HPTC solar service details and pay online.</p>
      </div>

      <form onSubmit={otpSent ? verify : sendOtp} noValidate>
        <div className="auth-field">
          <label htmlFor="name">Full Name<span className="required-star">*</span></label>
          <input
            id="name" className="auth-input" type="text" autoComplete="name"
            placeholder="Enter your full name" maxLength={100}
            value={name} disabled={otpSent || busy}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="auth-field">
          <label htmlFor="mobile">Mobile Number<span className="required-star">*</span></label>
          <div className="auth-phone">
            <span className="auth-phone-prefix">IN&nbsp; +91</span>
            <input
              id="mobile" type="tel" inputMode="numeric" autoComplete="tel-national"
              placeholder="Enter 10-digit mobile number" maxLength={10}
              value={mobile} disabled={otpSent || busy}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
            />
          </div>
        </div>

        <div className="auth-field">
          <label htmlFor="email">Email Address{emailRequired ? <span className="required-star">*</span> : <span className="auth-optional"> (optional)</span>}</label>
          <input
            id="email" className="auth-input" type="email" autoComplete="email"
            placeholder="you@example.com" maxLength={120}
            value={email} disabled={otpSent || busy}
            onChange={(e) => setEmail(e.target.value)}
          />
          <small className="auth-help">{emailRequired ? 'Your one-time password is sent to this email.' : otpMode === 'sms' ? 'Used only for payment reminders. Your OTP is sent by SMS.' : 'Optional.'}</small>
        </div>

        {otpSent && (
          <div className="auth-field">
            <label htmlFor="otp">Enter OTP<span className="required-star">*</span></label>
            <input
              id="otp" className="auth-input auth-otp" type="text" inputMode="numeric"
              autoComplete="one-time-code" placeholder="6-digit OTP" maxLength={6}
              value={otp} disabled={busy} autoFocus
              onChange={(e) => { setOtp(e.target.value.replace(/\D/g, '').slice(0, 6)); setError(''); }}
            />
            <small className="auth-help">OTP is valid for 5 minutes.</small>
          </div>
        )}

        {devOtp && (
          <div className="dev-otp">
            Local test mode - your OTP: <strong>{devOtp}</strong>
            <button type="button" className="auth-link-btn" onClick={() => setOtp(devOtp)}>Fill it</button>
          </div>
        )}

        {error && (
          <div className="auth-error" role="alert">
            {error}
            {/already registered/i.test(error) && <> <Link to="/login">Go to login</Link></>}
          </div>
        )}
        {message && !error && <div className="auth-success" role="status">{message}</div>}

        <button type="submit" className="auth-submit" disabled={busy}>
          <span>{busy ? 'Please wait...' : otpSent ? 'Verify & Create Account' : 'Get OTP'}</span>
          {!busy && <ArrowRight size={19} />}
        </button>

        {otpSent && (
          <div className="auth-row">
            <button type="button" className="auth-link-btn muted-btn" onClick={changeDetails} disabled={busy}>
              Change details
            </button>
            <button type="button" className="auth-link-btn" onClick={sendOtp} disabled={busy || cooldown > 0}>
              {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
            </button>
          </div>
        )}
      </form>

      <div className="auth-security"><ShieldCheck size={16} /><span>Secure OTP-based registration</span></div>
      <p className="auth-footer">Already registered?<Link to="/login">Login</Link></p>
    </AuthLayout>
  );
}
