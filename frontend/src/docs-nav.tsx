import {useEffect, useRef, useState} from 'react';
import {useText} from './i18n';

const sections = ['install', 'modules', 'browser', 'limits'] as const;

/** Docs sidebar: page links plus in-page sections, highlighting the section currently in view. */
export function DocsNav({go}: {go: (url: string) => void}) {
  const t = useText();
  const [active, setActive] = useState<string>(sections[0]);
  const pinnedUntil = useRef(0);
  useEffect(() => {
    let frame = 0;
    function update() {
      frame = 0;
      if (Date.now() < pinnedUntil.current) return;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (atBottom) {setActive(sections[sections.length - 1]); return;}
      let current: string = sections[0];
      for (const id of sections) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= window.innerHeight * 0.3) current = id;
      }
      setActive(current);
    }
    const schedule = () => {if (!frame) frame = requestAnimationFrame(update);};
    update();
    window.addEventListener('scroll', schedule, {passive: true});
    window.addEventListener('resize', schedule);
    return () => {window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); if (frame) cancelAnimationFrame(frame);};
  }, []);
  const labels: Record<(typeof sections)[number], string> = {
    install: t('Install', '설치'), modules: t('Package manager', '모듈 관리자'),
    browser: t('Browser output', '브라우저 출력'), limits: t('Current limitations', '현재 한계'),
  };
  return <aside className="text-sm text-muted md:sticky md:top-8 md:self-start">
    <div className="space-y-1 md:space-y-3 mb-5">
      <a className="block link font-semibold text-ink" href="/learn">{t('Beginner course', '입문 코스')}</a>
      <a className="block link font-semibold text-ink" href="/docs/syntax" onClick={event => {event.preventDefault(); go('/docs/syntax');}}>{t('Print, loops & syntax', 'print·반복문·문법')}</a>
      <a className="block link" href="/view">{t('Document viewer', '자료 뷰어')}</a>
    </div>
    <p className="eyebrow mb-2">{t('ON THIS PAGE', '이 페이지')}</p>
    <nav aria-label={t('On this page', '이 페이지')} className="border-l border-line">
      {sections.map(id => <a key={id} href={`#${id}`} onClick={() => {pinnedUntil.current = Date.now() + 800; setActive(id);}} aria-current={active === id ? 'location' : undefined}
        className={`flex items-center min-h-11 md:min-h-9 -ml-px pl-3 border-l-2 hover:text-ink ${active === id ? 'border-accent text-ink font-semibold' : 'border-transparent'}`}>{labels[id]}</a>)}
    </nav>
  </aside>;
}
