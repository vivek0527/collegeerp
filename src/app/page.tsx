'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, ArrowUpRight, Landmark } from 'lucide-react';
import { workspaces } from '@/components/portal-directory';
import styles from './campus-home.module.css';

export default function Home() {
  const [group, setGroup] = useState('Academics');
  return <div className={styles.page}>
    <header className={styles.header}>
      <Link href="/" className={styles.brand}><Landmark aria-hidden="true" />Algoeve</Link>
      <nav aria-label="Campus navigation"><a href="#directory">Directory</a><Link href="/login">Sign in <ArrowUpRight size={16}/></Link></nav>
    </header>
    <main>
      <section className={styles.hero}>
        <div className={styles.copy}><h1>Your campus.<br/><em>Your day.</em></h1>
          <p>From the first class to the final result, find your place in campus life.</p>
          <Link className={styles.primary} href="/login">Enter your portal <ArrowRight size={18}/></Link>
        </div>
        <div className={styles.courtyard} role="img" aria-label="Illustrated college courtyard with students outside the academic building" />
      </section>
      <section id="directory" className={styles.directory}>
        <div className={styles.directoryHeader}><h2>Find your workspace</h2>
          <div role="group" aria-label="Workspace groups">{['Academics','Leadership','Operations'].map(name =>
            <button key={name} type="button" aria-pressed={group === name} onClick={() => setGroup(name)}>{name}</button>)}</div>
        </div>
        <div className={styles.entries}>{workspaces.filter(item => item.group === group).map(({path,name,action,icon:Icon,tone}) =>
          <Link href={'/portal/'+path} key={path}><span className={styles.symbol} style={{backgroundColor:tone}}><Icon size={23}/></span>
            <div><h3>{name}</h3><p>{action}</p></div><ArrowUpRight size={17}/></Link>)}</div>
      </section>
    </main>
  </div>;
}

