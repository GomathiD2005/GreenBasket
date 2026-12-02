/**
 * @file client/src/components/Layout/TestCredentialsHint.jsx
 * @description Small semi-transparent floating widget with the seeded test
 * login credentials. Click a field to copy it. Only rendered in local dev.
 */

import { useState } from 'react';
import { FaCopy, FaCheck, FaTimes } from 'react-icons/fa';

const TEST_EMAIL = 'test@grncart.com';
const TEST_PASSWORD = 'password123';

const FIELDS = [
  { key: 'email', label: 'Email', value: TEST_EMAIL },
  { key: 'password', label: 'Password', value: TEST_PASSWORD },
];

export default function TestCredentialsHint() {
  const [visible, setVisible] = useState(true);
  const [copied, setCopied] = useState('');

  if (!import.meta.env.DEV || !visible) return null;

  const copy = async (key, value) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const area = document.createElement('textarea');
      area.value = value;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
    setCopied(key);
    setTimeout(() => setCopied(''), 1500);
  };

  return (
    <div className="fixed bottom-4 left-4 z-[9998] w-56 rounded-xl border border-emerald-300/50 bg-white/60 shadow-lg backdrop-blur-md">
      <div className="flex items-center justify-between border-b border-emerald-200/50 px-3 py-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Test Login
        </span>
        <button
          type="button"
          onClick={() => setVisible(false)}
          aria-label="Dismiss test login info"
          className="text-gray-400 transition-colors hover:text-gray-600"
        >
          <FaTimes size={10} />
        </button>
      </div>

      <div className="space-y-1.5 p-2">
        {FIELDS.map(({ key, label, value }) => (
          <button
            key={key}
            type="button"
            onClick={() => copy(key, value)}
            title={`Copy ${label.toLowerCase()}`}
            className="group flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-emerald-100/60"
          >
            <span className="min-w-0">
              <span className="block text-[9px] uppercase tracking-wider text-gray-400">
                {label}
              </span>
              <span className="block truncate font-mono text-[11px] text-gray-700">
                {value}
              </span>
            </span>
            {copied === key ? (
              <FaCheck className="shrink-0 text-emerald-600" size={11} />
            ) : (
              <FaCopy className="shrink-0 text-gray-400 group-hover:text-emerald-600" size={11} />
            )}
          </button>
        ))}
      </div>

      <p className="px-3 pb-2 text-[9px] text-gray-400">Click a field to copy</p>
    </div>
  );
}
