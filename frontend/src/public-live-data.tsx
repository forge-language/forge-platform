import {useCallback, useEffect, useRef, useState} from 'react';
import {useText} from './i18n';
import {viewerLink} from './live-data';

type Distribution = {median?: number; min?: number; max?: number};
export type Repository = {name: string; url: string; description: string | null; default_branch: string; pushed_at: string | null; stars: number; forks: number; open_items: number; archived: boolean};
export type SourceDocument = {title: string; date?: string; path: string; url: string; repository: string; commit: string; sha256: string};
export type PullRequest = {number: number; title: string; url: string; state: string; merged_at: string | null; author: string; labels: string[]};
export type LiveManifest = {
  schema_version: number; generated_at: string; content_id: string; repositories: Repository[];
  activity?: {updated_at: string; repository: string; stats: {stars: number; forks: number; open_items: number}; pulls: PullRequest[]};
  documents: SourceDocument[]; reports: SourceDocument[];
  latest_benchmark: {status: string; measured_at?: string; url?: string; run_url?: string; source_revisions?: Record<string, string>; summary?: Record<string, unknown>};
  errors?: {component: string; message: string}[];
};
export type BenchmarkReport = {
  schema_version: number; measured_at: string; source_revisions: Record<string, string>;
  environment: Record<string, unknown>; run_url?: string; scope: string; repeats: number;
  summary: {scheduler?: {case: string; wall_ms: Distribution; process_cpu_ms: Distribution}[]; strings?: Record<string, unknown>[] | Record<string, unknown>; parser?: {parse_seconds?: Distribution; realloc_calls?: Distribution}};
  checks?: Record<string, unknown>;
};
export function useLiveJson<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const refreshRef = useRef<() => void>(() => {});
  useEffect(() => {
    let active = true;
    let inFlight = false;
    const controller = new AbortController();
    async function refresh() {
      if (inFlight) return;
      inFlight = true;
      if (active) setLoading(true);
      try {
        const response = await fetch(url, {cache: 'no-store', signal: controller.signal});
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        let value;
        try {value = await response.json();}
        catch {throw new Error(`HTTP ${response.status}: not JSON`);}
        if (url.endsWith('/manifest.json') && (!value || value.schema_version !== 1 || typeof value.generated_at !== 'string' || !Array.isArray(value.repositories) || !Array.isArray(value.documents) || !Array.isArray(value.reports))) {
          throw new Error('invalid public data format');
        }
        if (url.endsWith('/benchmarks/latest.json') && (!value || value.schema_version !== 1 || typeof value.measured_at !== 'string' || !value.summary || !value.environment || !value.source_revisions)) {
          throw new Error('invalid measurement data format');
        }
        if (active) {setData(value); setError(''); setCheckedAt(new Date().toISOString());}
      } catch (cause) {
        if (active && !(cause instanceof DOMException && cause.name === 'AbortError')) setError(cause instanceof Error ? cause.message : String(cause));
      } finally {inFlight = false; if (active) setLoading(false);}
    }
    refreshRef.current = () => void refresh();
    void refresh();
    const interval = window.setInterval(() => void refresh(), 60_000);
    return () => {active = false; controller.abort(); window.clearInterval(interval);};
  }, [url]);
  const retry = useCallback(() => refreshRef.current(), []);
  return {data, error, checkedAt, loading, retry};
}
function korean() {return typeof document !== 'undefined' && document.documentElement.lang === 'ko';}
export function timestamp(value?: string | null) {
  const missing = korean() ? '시각 정보 없음' : 'time unavailable';
  if (!value) return missing;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleString(korean() ? 'ko-KR' : 'en-US') : missing;
}
export function LiveStatus({generatedAt, checkedAt, error, loading, onRetry}: {generatedAt?: string; checkedAt: string | null; error: string; loading?: boolean; onRetry?: () => void}) {
  const t = useText();
  const stale = generatedAt && Date.now() - Date.parse(generatedAt) > 15 * 60_000;
  return <div className="text-sm text-muted leading-7 mb-8" aria-live="polite">
    {generatedAt && <p>{t('Data generated', '데이터 생성')}: {timestamp(generatedAt)}{stale ? t(' · stale snapshot', ' · 오래된 스냅샷') : ''}</p>}
    {checkedAt && <p>{t('Last checked', '최근 조회')}: {timestamp(checkedAt)} · {t('checked in your browser every 60 seconds', '브라우저에서 60초마다 확인')}</p>}
    {error && <div role="alert" className="mt-3 border border-line border-l-4 border-l-accent bg-surface px-4 py-3 text-ink">
      <p className="font-semibold">{checkedAt ? t('Refresh failed.', '갱신에 실패했습니다.') : t('Could not load live data.', '실시간 데이터를 불러오지 못했습니다.')}</p>
      <p className="text-muted">{checkedAt ? t('Showing the last data received.', '마지막으로 받은 데이터를 표시합니다.') : t('The data source may be temporarily unavailable.', '데이터 소스가 일시적으로 응답하지 않을 수 있습니다.')}</p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-2">
        {onRetry && <button type="button" className="secondary min-h-11 py-2" onClick={onRetry} disabled={loading}>{loading ? t('Retrying…', '다시 시도하는 중…') : t('Try again', '다시 시도')}</button>}
        <details className="text-xs text-muted"><summary className="cursor-pointer py-3">{t('Technical details', '기술 정보')}</summary><code className="break-all">{error}</code></details>
      </div>
    </div>}
  </div>;
}
export function SourceLinks({documents}: {documents: SourceDocument[]}) {
  const t = useText();
  return <div className="border-t border-line">{documents.map(document => <article key={document.url} className="border-b border-line py-6">
    <div className="flex flex-wrap justify-between gap-3"><h3 className="text-xl font-semibold"><a className="link" href={document.url}>{document.title} ↗</a></h3>{document.date && <time className="font-mono text-sm text-muted">{document.date}</time>}</div>
    <a className="link inline-block text-sm mt-3" href={viewerLink(document.url)}>{t('Read on this site', '사이트에서 읽기')}</a><p className="text-sm text-muted mt-3">{document.repository} · <code className="break-all">{document.commit}</code></p>
    <details className="text-xs text-muted mt-3"><summary className="cursor-pointer">{t('File verification', '파일 검증 정보')}</summary><p className="break-all mt-2">{document.path}<br/>SHA-256: {document.sha256}</p></details>
  </article>)}</div>;
}
