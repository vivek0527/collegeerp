'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import WorkspaceBanner from './WorkspaceBanner';
import { workspaces } from './portal-directory';
import styles from './PortalLayout.module.css';
import { useSidebar } from './SidebarContext';
import CampusAssistant from './ai/CampusAssistant';

interface PortalLayoutProps {
  children: React.ReactNode;
}

function PortalInner({ user, children }: { user: any; children: React.ReactNode }) {
  const { sidebarOpen, closeSidebar } = useSidebar();
  const role = usePathname().split('/')[2];
  const tone = workspaces.find(item => item.path === role)?.tone;

  return (
    <div className={styles.container} style={{ '--workspace-tone': tone } as React.CSSProperties}>
      {/* Sidebar manages its own transform via isOpen prop */}
      <Sidebar user={user} isOpen={sidebarOpen} />
      {sidebarOpen && <button className={styles.scrim} onClick={closeSidebar} aria-label="Close navigation" />}

      {/* Main wrapper smoothly shifts with sidebar */}
      <div
        className={`${styles.mainWrapper} ${sidebarOpen ? styles.shifted : ''}`}
      >
        <Navbar />
        <main className={styles.content}><WorkspaceBanner />{children}</main>
      </div>
    </div>
  );
}

export default function PortalLayout({ children }: PortalLayoutProps) {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [aiAvailable, setAiAvailable] = useState(false);
  const [demoAssistant, setDemoAssistant] = useState(false);
  const router = useRouter();

  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          setAiAvailable(data.campusIntelligence === true);
          setDemoAssistant(data.campusIntelligenceDemo === true);
        } else {
          router.push('/login');
        }
      } catch {
        router.push('/login');
      } finally {
        setLoading(false);
      }
    }
    checkAuth();
  }, [router]);

  if (loading) {
    return (
      <div className={styles.loaderContainer}>
        <div className={styles.spinner}></div>
        <p>Opening your portal…</p>
      </div>
    );
  }

  if (!user) return null;

  return (
    <>
      <PortalInner user={user}>{children}</PortalInner>
      <CampusAssistant student={user.role === 'STUDENT'} available={aiAvailable || demoAssistant} demo={demoAssistant} />
    </>
  );
}
