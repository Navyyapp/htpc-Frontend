import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';

import api, { errorMessage } from '../api';
import AuthLayout from './AuthLayout';

const RESEND_SECONDS = 30;

export default function LoginPage() {
  const navigate = useNavigate();

  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [customerExists, setCustomerExists] = useState(true);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function sendOtp(e) {
    e?.preventDefault();
    if (busy) return;
    setError(''); setMessage(''); setCustomerExists(true);

    if (!/^[6-9]\d{9}$/.test(mobile)) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }

    setBusy(true);
    try {
      const { data } = await api.post('/auth/login/send-otp', { mobile });
      setOtpSent(true);
      setOtp('');
      setCooldown(RESEND_SECONDS);
      setDevOtp(data.devOtp ? String(data.devOtp) : '');
      setMessage(data.message || 'OTP sent.');
    } catch (err) {
      if (err.response?.status === 404) setCustomerExists(false);
      setError(errorMessage(err, 'Unable to send OTP. Please try again.'));
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp(e) {
    e.preventDefault();
    if (busy) return;
    setError(''); setMessage('');

    if (!/^\d{6}$/.test(otp)) {
      setError('Enter the 6-digit OTP.');
      return;
    }

    setBusy(true);
    try {
      const { data } = await api.post('/auth/login/verify-otp', { mobile, otp });
      if (!data.token) throw new Error('Login failed. Please try again.');
      localStorage.setItem('hptc_token', data.token);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(errorMessage(err, err.message || 'Invalid OTP. Please try again.'));
    } finally {
      setBusy(false);
    }
  }

  function changeNumber() {
    setOtpSent(false); setOtp(''); setDevOtp('');
    setError(''); setMessage(''); setCooldown(0);
  }

  return (
    <AuthLayout>
      <div className="auth-brand">
        <img src="/hptc-logo.png" alt="Hoshang Patel Techcenter" />
      </div>

      <div className="auth-tabs">
        <Link to="/signup" className="auth-tab">Create Account</Link>
        <Link to="/login" className="auth-tab active">Login</Link>
      </div>

      <div className="auth-heading">
        <h2>Welcome Back</h2>
        <p>Login to access your HPTC account</p>
      </div>

      <form onSubmit={otpSent ? verifyOtp : sendOtp} noValidate>
        <div className="auth-field">
          <label htmlFor="mobile">Mobile Number<span className="required-star">*</span></label>
          <div className="auth-phone">
            <span className="auth-phone-prefix">IN&nbsp; +91</span>
            <input
              id="mobile" type="tel" inputMode="numeric" autoComplete="tel-national"
              placeholder="Enter 10-digit mobile number" maxLength={10}
              value={mobile} disabled={otpSent || busy}
              onChange={(e) => { setMobile(e.target.value.replace(/\D/g, '').slice(0, 10)); setCustomerExists(true); }}
            />
          </div>
          <small className="auth-help">Use the mobile number registered with HPTC. Your OTP is sent to it.</small>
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
            {!customerExists && <> <Link to="/signup">Create your account</Link></>}
          </div>
        )}
        {message && !error && <div className="auth-success" role="status">{message}</div>}

        <button type="submit" className="auth-submit" disabled={busy}>
          <span>{busy ? 'Please wait...' : otpSent ? 'Verify & Login' : 'Get OTP'}</span>
          {!busy && <ArrowRight size={19} />}
        </button>

        {otpSent && (
          <div className="auth-row">
            <button type="button" className="auth-link-btn muted-btn" onClick={changeNumber} disabled={busy}>
              Change mobile number
            </button>
            <button type="button" className="auth-link-btn" onClick={sendOtp} disabled={busy || cooldown > 0}>
              {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
            </button>
          </div>
        )}
      </form>

      <div className="auth-security"><ShieldCheck size={16} /><span>Secure OTP-based login</span></div>
      <p className="auth-footer">New to HPTC?<Link to="/signup">Create an account</Link></p>
    </AuthLayout>
  );
}
