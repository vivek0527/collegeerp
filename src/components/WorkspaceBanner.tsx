'use client';

import type { CSSProperties } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, ChevronRight } from 'lucide-react';
import { workspaces } from './portal-directory';
import styles from './WorkspaceBanner.module.css';

export default function WorkspaceBanner() {
  const [, role, ...sections] = usePathname().split('/').filter(Boolean);
  const workspace = workspaces.find(item => item.path === role);
  if (!workspace) return null;
  const { name, action, link, icon: Icon, tone } = workspace;
  const root = '/portal/' + role;
  const colors = { '--workspace-tone': tone } as CSSProperties;
  if (sections.length) return <nav className={styles.trail} style={colors} aria-label="Breadcrumb">
    <Link href={root}><Icon size={16}/>{name}</Link><ChevronRight size={14}/><span aria-current="page">{sections.join(' / ').replaceAll('-', ' ')}</span>
  </nav>;
  return <header className={styles.banner} style={colors}>
    <div className={styles.intro}><h1>{name} workspace</h1>
      <Link href={root+'/'+link}>{action}<ArrowUpRight size={17}/></Link></div>
    <div aria-hidden="true" className={styles.art}><span/><i/><b><Icon strokeWidth={1.15}/></b></div>
  </header>;
}

