'use client';

import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import styles from './DashboardComponents.module.css';
import { useDate } from '../DateContext';
import {
  User,
  GraduationCap,
  Calendar,
  CreditCard,
  Bell,
  CheckCircle,
  FileText,
  UserCheck,
} from 'lucide-react';

export default function ParentDashboard({ subPage }: { subPage?: string }) {
  const { formatDate } = useDate();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [notices, setNotices] = useState<any[]>([]);
  const [fees, setFees] = useState<any[]>([]);

  useEffect(() => {
    async function loadData() {
      try {
        const meRes = await fetch('/api/auth/me');
        if (meRes.ok) {
          const meData = await meRes.json();
          setProfile(meData.user);
        }
        const noticeRes = await fetch('/api/notices');
        if (noticeRes.ok) {
          const noticeData = await noticeRes.json();
          setNotices(noticeData.notices || []);
        }
        const feeRes = await fetch('/api/fees?mode=allocations');
        if (feeRes.ok) {
          const feeData = await feeRes.json();
          setFees(feeData.allocations || []);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  if (loading) {
    return (
      <div className={styles.container}>
        <p>Loading your family portal…</p>
      </div>
    );
  }

  if (!profile) return <p role="status">Your profile could not be loaded. <Link href="/login">Sign in again</Link></p>;

  const sample = profile.collegeId === 'mock-college-id';
  const balance = fees.length ? fees.reduce((sum, fee) => sum + Number(fee.dueAmount), 0) : sample ? 3500 : null;
  const child = profile.parentProfile?.students[0];

  // Component cards as functions
  const renderExamsCard = () => !sample ? <section className={styles.sectionCard}><h3>Exam results</h3><p>No results available.</p></section> : (
    <div className={styles.sectionCard}>
      <div className={styles.cardHeader}>
        <h3 className={styles.cardTitle}>
          <GraduationCap size={18} className="text-primary" />
          <span>Exam results</span>
        </h3>
      </div>
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Exam Event</th>
              <th>Subject</th>
              <th>Full Marks</th>
              <th>Marks Obtained</th>
              <th>Grade</th>
              <th>Remarks</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>First Term Examination 2083</td>
              <td>Mathematics</td>
              <td>100</td>
              <td>84.5</td>
              <td><span className="badge badge-success">A</span></td>
              <td>Excellent analytical skills, active class participation.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderAttendanceCard = () => !sample ? <section className={styles.sectionCard}><h3>Attendance history</h3><p>No attendance records available.</p></section> : (
    <div className={styles.sectionCard}>
      <div className={styles.cardHeader}>
        <h3 className={styles.cardTitle}>
          <UserCheck size={18} className="text-success" />
          <span>Attendance history</span>
        </h3>
      </div>
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Date</th>
              <th>Subject</th>
              <th>Status</th>
              <th>Marked By</th>
              <th>Remarks</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>2083-03-15 BS</td>
              <td>Mathematics</td>
              <td><span className="badge badge-success">PRESENT</span></td>
              <td>Mr. Santosh Dahal</td>
              <td>Regular</td>
            </tr>
            <tr>
              <td>2083-03-14 BS</td>
              <td>Mathematics</td>
              <td><span className="badge badge-success">PRESENT</span></td>
              <td>Mr. Santosh Dahal</td>
              <td>Regular</td>
            </tr>
            <tr>
              <td>2083-03-13 BS</td>
              <td>Mathematics</td>
              <td><span className="badge badge-danger">ABSENT</span></td>
              <td>Mr. Santosh Dahal</td>
              <td>Sick leave request filed by parent</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderNoticesCard = () => {
    const fullBoard = subPage === 'notices';
    const items = fullBoard ? notices : notices.slice(0, 3);
    return <section className={fullBoard ? styles.board : styles.sectionCard}>
      {fullBoard ? <header className={styles.boardHeading}><h1>Notice board</h1><span>{notices.length} {notices.length === 1 ? 'notice' : 'notices'}</span></header> :
        <div className={styles.cardHeader}><h3 className={styles.cardTitle}><Bell size={18} />Notice board</h3><Link className={styles.attachment} href="/portal/parent/notices">View all</Link></div>}
      <div className={styles.noticeList}>
        {items.map(n => <article key={n.id} className={styles.noticeItem}>
          <time className={styles.noticeDate} dateTime={n.createdAt}>{formatDate(n.createdAt)}</time>
          <h3 className={styles.noticeTitle}>{n.title}</h3>
          <p className={styles.noticeBody}>{n.content}</p>
          {n.attachmentUrl && <a className={styles.attachment} href={n.attachmentUrl} target="_blank" rel="noopener noreferrer">Open attachment</a>}
          <span className={styles.byline}>{n.createdBy?.name || 'Administrator'}</span>
        </article>)}
        {!items.length && <p className={styles.noticeItem}>No notices have been posted.</p>}
      </div>
    </section>;
  };

  const renderFeesCard = () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {fees.length > 0 ? (
        fees.map((f) => (
          <div key={f.id} className={styles.sectionCard}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>
                <CreditCard size={18} className="text-danger" />
                <span>Fee account · {f.feeStructure.title}</span>
              </h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.9rem' }}>
              <p><strong>Fee Title:</strong> {f.feeStructure.title}</p>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Charged Amount:</span>
                <span>NPR {f.feeStructure.amount}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted)' }}>Amount Paid:</span>
                <span className="text-success">NPR {f.amountPaid}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed var(--border-color)', paddingTop: '8px' }}>
                <span style={{ fontWeight: 600 }}>Due Balance:</span>
                <span className="text-danger" style={{ fontWeight: 600 }}>NPR {f.dueAmount}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
                <span>Due Date:</span>
                <span>{formatDate(f.feeStructure.dueDateAD, f.feeStructure.dueDateBS)}</span>
              </div>
              <span className={`badge ${f.status === 'PAID' ? 'badge-success' : f.status === 'PARTIAL' ? 'badge-warning' : 'badge-danger'}`} style={{ alignSelf: 'flex-start', marginTop: '6px' }}>
                {f.status === 'PAID' ? 'FULLY PAID' : f.status === 'PARTIAL' ? 'PARTIALLY PAID' : 'UNPAID / OVERDUE'}
              </span>
            </div>
          </div>
        ))
      ) : !sample ? <p className={styles.sectionCard}>No fee records available.</p> : (
        <div className={styles.sectionCard}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>
              <CreditCard size={18} className="text-danger" />
              <span>Fee account</span>
            </h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.9rem' }}>
            <p><strong>Fee Plan: Shrawan Tuition 2083</strong></p>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Charged Amount:</span>
              <span>NPR 8,500</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted)' }}>Amount Paid:</span>
              <span className="text-success">NPR 5,000</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed var(--border-color)', paddingTop: '8px' }}>
              <span style={{ fontWeight: 600 }}>Due Balance:</span>
              <span className="text-danger" style={{ fontWeight: 600 }}>NPR 3,500</span>
            </div>
            <span className="badge badge-warning" style={{ alignSelf: 'flex-start', marginTop: '6px' }}>
              PARTIAL PAYMENT RECEIVED
            </span>
          </div>
        </div>
      )}
    </div>
  );

  const renderSubPageContent = () => {
    switch (subPage?.toLowerCase()) {
      case 'attendance':
        return renderAttendanceCard();
      case 'fees':
        return renderFeesCard();
      case 'exams':
        return renderExamsCard();
      case 'notices':
        return renderNoticesCard();
      default:
        return (
          <div className={styles.sectionCard}>
            <p>This page is unavailable. <Link href="/portal/parent">Return to the family overview</Link></p>
          </div>
        );
    }
  };

  return (
    <div className={styles.container + " fade-in"}>
      {!subPage ? (
        <>
          {/* Welcome */}
          <div className={styles.welcomeSection}>
            <div className={styles.welcomeText}>
              <h2>Family overview</h2>
              <p>{child?.user?.name ? <>School records for <strong>{child.user.name}</strong></> : 'No linked student'}{sample && ' · Sample records'}</p>
            </div>
          </div>

          {/* Stats Cards */}
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={styles.statInfo}>
                <span className={styles.statLabel}>Child Attendance</span>
                <span className={styles.statValue}>{sample ? '80%' : '—'}</span>
                <span className={styles.statDesc}>{sample ? '4 of 5 days marked present' : 'No attendance summary available'}</span>
              </div>
              <div className={`${styles.statIcon} ${styles.primaryIcon}`}>
                <UserCheck size={22} />
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statInfo}>
                <span className={styles.statLabel}>Outstanding fees</span>
                <span className={styles.statValue}>{balance === null ? '—' : 'NPR ' + balance.toLocaleString('en-IN')}</span>
                <span className={styles.statDesc}>Outstanding across fee allocations</span>
              </div>
              <div className={`${styles.statIcon} ${styles.dangerIcon}`}>
                <CreditCard size={22} />
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statInfo}>
                <span className={styles.statLabel}>Academic Standings</span>
                <span className={styles.statValue}>{sample ? 'A' : '—'}</span>
                <span className={styles.statDesc}>{sample ? 'First term grade' : 'No grade available'}</span>
              </div>
              <div className={`${styles.statIcon} ${styles.successIcon}`}>
                <GraduationCap size={22} />
              </div>
            </div>
          </div>

          <div className={styles.mainGrid}>
            {/* Left Side */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {renderExamsCard()}
              {renderAttendanceCard()}
            </div>

            {/* Right Side */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {renderNoticesCard()}
              {renderFeesCard()}
            </div>
          </div>
        </>
      ) : (
        <div style={{ marginTop: '24px' }}>
          {renderSubPageContent()}
        </div>
      )}
    </div>
  );
}
