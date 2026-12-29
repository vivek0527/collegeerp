'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import styles from './page.module.css';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  Landmark,
} from 'lucide-react';

const DEMO_ACCOUNTS = [
  { label: 'System Admin', email: 'admin@kmc.edu.np', role: 'ADMIN' },
  { label: 'College Chairperson', email: 'chairperson@kmc.edu.np', role: 'CHAIRPERSON' },
  { label: 'Campus Principal', email: 'principal@kmc.edu.np', role: 'PRINCIPAL' },
  { label: 'Vice Principal', email: 'vp@kmc.edu.np', role: 'VICE_PRINCIPAL' },
  { label: 'Academic Teacher', email: 'teacher@kmc.edu.np', role: 'TEACHER' },
  { label: 'College Student', email: 'student@kmc.edu.np', role: 'STUDENT' },
  { label: 'Student Parent', email: 'parent@kmc.edu.np', role: 'PARENT' },
  { label: 'Accounts Manager', email: 'acchead@kmc.edu.np', role: 'ACCOUNTS_HEAD' },
  { label: 'Accounts Officer', email: 'accofficer@kmc.edu.np', role: 'ACCOUNTS_OFFICER' },
  { label: 'HR Manager', email: 'hr@kmc.edu.np', role: 'HR' },
  { label: 'College Librarian', email: 'librarian@kmc.edu.np', role: 'LIBRARIAN' },
  { label: 'Exam Administrator', email: 'examdept@kmc.edu.np', role: 'EXAM_DEPT' },
  { label: 'Reception Desk', email: 'reception@kmc.edu.np', role: 'RECEPTION' },
];

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const router = useRouter();

  const handleDemoSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedIndex = parseInt(e.target.value, 10);
    if (!isNaN(selectedIndex)) {
      const selected = DEMO_ACCOUNTS[selectedIndex];
      setEmail(selected.email);
      setPassword('');
      setError('');
    } else {
      setEmail('');
      setPassword('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        router.push('/portal');
        router.refresh();
      } else {
        setError(data.error || 'Invalid credentials or inactive account.');
      }
    } catch (err) {
      console.error(err);
      setError('A connection error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.splitWrapper}>
      <div className={styles.visualPane}>
        <Link href="/" className={styles.brand}><Landmark size={24} /> Algoeve</Link>
        <div className={styles.campusArt} role="img" aria-label="Illustrated college courtyard" />
      </div>
      <div className={styles.formPane}>
        <div className={styles.formContentBox}>
          {/* Logo brand & tagging */}
          <div className={styles.rightLogoBlock}>
            <Link href="/" className={styles.backLink}>Back to campus</Link>
            <h1 className={styles.rightWelcomeTitle}>Sign in.</h1>
            <p className={styles.rightWelcomeSubtitle}>Use your college email to open your portal.</p>
          </div>

          <form onSubmit={handleSubmit} className={styles.form}>
            {error && <div role="alert" className={styles.error}>{error}</div>}

            {process.env.NODE_ENV !== 'production' && (
            <div className={styles.inputGroup}>
              <label htmlFor="demo-selector">Sample account</label>
              <select
                id="demo-selector"
                onChange={handleDemoSelect}
                className={styles.selectInput}
                defaultValue=""
              >
                <option value="">Choose an account</option>
                {DEMO_ACCOUNTS.map((account, idx) => (
                  <option key={account.email} value={idx}>
                    {account.label}
                  </option>
                ))}
              </select>
            </div>)}

            {/* Username field */}
            <div className={styles.inputWrapper}>
              <div className={styles.inputIcon}>
                <User size={18} />
              </div>
              <input
                id="email-input"
                type="email"
                aria-label="College email" autoComplete="username" placeholder="College email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={styles.textInput}
                disabled={loading}
                required
              />
            </div>

            {/* Password field */}
            <div className={styles.inputWrapper}>
              <div className={styles.inputIcon}>
                <Lock size={18} />
              </div>
              <input
                id="password-input"
                type={showPassword ? 'text' : 'password'}
                aria-label="Password" autoComplete="current-password" placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={styles.textInput}
                disabled={loading}
                required
              />
              <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'}
                className={styles.passwordToggle}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {/* Remember Me and Forgot Password Action Bar */}
            <div className={styles.actionBar}>
              <label className={styles.rememberMeLabel}>
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Remember me</span>
              </label>

              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  alert('Please contact reception staff to manage or reset your campus credentials.');
                }}
                className={styles.forgotLink}
              >
                Forgot Password?
              </a>
            </div>

            {/* Submit Action */}
            <button type="submit" className={styles.royalBlueBtn} disabled={loading}>
              <LogIn size={18} />
              <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
            </button>
          </form>


        </div>
      </div>
    </div>
  );
}
