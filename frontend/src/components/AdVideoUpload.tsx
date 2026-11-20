'use client';

import { useEffect, useRef, useState } from 'react';
import { Film, Trash2 } from 'lucide-react';
import { apiCall } from '@/lib/api';
import { videoFileProblem } from '@/lib/video';

function durationOf(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement('video');
    v.preload = 'metadata';
    const done = (d: number | null) => { URL.revokeObjectURL(url); resolve(d); };
    v.onloadedmetadata = () => done(Number.isFinite(v.duration) ? v.duration : null);
    v.onerror = () => done(null);
    v.src = url;
  });
}

function put(url: string, file: File, headers: Record<string, string>, onProgress: (p: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Upload failed (${xhr.status})`)));
    xhr.onerror = () => reject(new Error('Upload failed. Check your connection and try again.'));
    xhr.send(file);
  });
}

// One short video per ad. Shown only when the server has video storage switched on.
export default function AdVideoUpload({ listingId, initialUrl }: { listingId: number; initialUrl: string | null }) {
  const [enabled, setEnabled] = useState(false);
  const [url, setUrl] = useState<string | null>(initialUrl);
  const [progress, setProgress] = useState<number | null>(null);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    apiCall('/settings/features').then((r) => setEnabled(!!r.data?.video)).catch(() => setEnabled(false));
  }, []);
  useEffect(() => setUrl(initialUrl), [initialUrl]); // eslint-disable-line react-hooks/set-state-in-effect -- follow the loaded ad

  if (!enabled) return null;

  async function choose(file: File | undefined) {
    if (!file) return;
    setNote(null);
    const problem = videoFileProblem(file, await durationOf(file));
    if (problem) return setNote({ ok: false, text: problem });
    try {
      setProgress(0);
      const start = await apiCall(`/listings/${listingId}/video/start`, { method: 'POST', body: JSON.stringify({ contentType: file.type, size: file.size }) });
      await put(start.data.uploadUrl, file, start.data.headers ?? {}, setProgress);
      const done = await apiCall(`/listings/${listingId}/video/finish`, { method: 'POST', body: JSON.stringify({ key: start.data.key }) });
      setUrl(done.data.videoUrl);
      setNote({ ok: true, text: 'Video added to your ad.' });
    } catch (err) {
      setNote({ ok: false, text: (err as Error).message || 'Could not upload the video.' });
    } finally {
      setProgress(null);
      if (input.current) input.current.value = '';
    }
  }

  async function remove() {
    if (!window.confirm('Remove the video from this ad?')) return;
    try {
      await apiCall(`/listings/${listingId}/video`, { method: 'DELETE' });
      setUrl(null);
      setNote({ ok: true, text: 'Video removed.' });
    } catch {
      setNote({ ok: false, text: 'Could not remove the video.' });
    }
  }

  return (
    <section className="mt-6 rounded-xl border border-gray-200 bg-white p-6" aria-labelledby="video-heading">
      <h2 id="video-heading" className="flex items-center gap-2 text-lg font-semibold text-gray-900"><Film className="h-5 w-5 text-indigo-600" aria-hidden="true" /> Video</h2>
      <p className="mt-1 text-sm text-gray-600">Add one short walk-around video (up to 60 seconds, 50 MB). Ads with video get more serious buyers.</p>
      {url && (
        <video src={url} controls preload="metadata" playsInline className="mt-4 aspect-video w-full rounded-lg bg-black" />
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <label className={`inline-flex cursor-pointer items-center rounded-lg px-4 py-2 font-semibold ${progress !== null ? 'pointer-events-none bg-gray-200 text-gray-500' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}>
          {progress !== null ? `Uploading… ${progress}%` : url ? 'Replace video' : 'Add a video'}
          <input ref={input} type="file" accept="video/mp4,video/webm,video/quicktime" className="sr-only" onChange={(e) => choose(e.target.files?.[0])} disabled={progress !== null} />
        </label>
        {url && progress === null && (
          <button type="button" onClick={remove} className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-4 py-2 font-semibold text-gray-700 hover:bg-gray-50"><Trash2 className="h-4 w-4" aria-hidden="true" /> Remove</button>
        )}
      </div>
      {progress !== null && <div className="mt-3 h-2 overflow-hidden rounded bg-gray-100" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-indigo-600 transition-all" style={{ width: `${progress}%` }} /></div>}
      {note && <p role="status" className={`mt-2 text-sm ${note.ok ? 'text-emerald-700' : 'text-red-600'}`}>{note.text}</p>}
    </section>
  );
}
