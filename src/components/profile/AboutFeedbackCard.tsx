import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  HelpCircle,
  Info,
  Mail,
  MessageSquare,
} from 'lucide-react';
import { AppLogo } from '../common/AppLogo';

const SUPPORT_EMAIL = 'vivekharinkhede30@gmail.com';

const TOPICS = [
  { id: 'Feedback', label: 'Feedback' },
  { id: 'Help & Support', label: 'Help & Query' },
  { id: 'Bug Report', label: 'Report a Bug' },
  { id: 'Feature Request', label: 'Suggestion' },
] as const;

const HELP_ITEMS = [
  {
    q: 'Where are my match records saved?',
    a: 'By default, records are saved permanently inside a "TIVRO Scorebook" folder in your own Google Drive account. You can also switch to Phone Storage above anytime.',
  },
  {
    q: 'Will my matches appear after logging out and back in?',
    a: 'Yes! Sign back in with the same Google account on any phone or computer and all your tournaments, teams, and matches load automatically from Google Drive.',
  },
  {
    q: 'How do I delete old matches or change player names?',
    a: 'Use the pencil icon next to any player name on the live screen or scorecard to rename them. Use the Delete button in Match History or Storage & Saved Records above to remove old matches.',
  },
];

export function AboutFeedbackCard() {
  const [topic, setTopic] = useState<(typeof TOPICS)[number]['id']>('Feedback');
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const subject = `TIVRO Scorebook - ${topic}`;
  const body = message.trim()
    ? message.trim()
    : `Hi Vivek,\n\nI would like to share a ${topic.toLowerCase()} about TIVRO Scorebook:\n\n`;

  const mailtoHref = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(body)}`;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: no-op if clipboard is blocked
    }
  };

  return (
    <div className="space-y-6">
      {/* About Section */}
      <section className="rounded-2xl bg-[#131E33] border border-[#1E2E4A] p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Info className="h-5 w-5 text-[#FACC15]" />
          <h2 className="text-lg font-bold text-white">About</h2>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-fit rounded-2xl bg-[#0B1220] border border-[#FACC15]/35 p-1.5 shrink-0">
            <AppLogo className="h-16 w-16 rounded-xl" />
          </div>
          <div className="space-y-1">
            <h3 className="font-brand text-2xl font-extrabold tracking-tight leading-none">
              <span className="text-[#FACC15]">TIVRO</span>{' '}
              <span className="text-white">Scorebook</span>
            </h3>
            <p className="text-sm font-semibold text-[#4ADE80]">
              Created by Vivek Harinkhede
            </p>
            <p className="text-xs text-[#94A3B8] leading-relaxed max-w-xl">
              Tap-to-score cricket scoring app built for local village
              tournaments — with live ball-by-ball scoreboards, full scorecards,
              and permanent Google Drive or Phone Storage.
            </p>
          </div>
        </div>
      </section>

      {/* Feedback & Help Section */}
      <section className="rounded-2xl bg-[#131E33] border border-[#1E2E4A] p-5 sm:p-6 space-y-5">
        <div>
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-[#4ADE80]" />
            <h2 className="text-lg font-bold text-white">Feedback & Help</h2>
          </div>
          <p className="mt-1 text-xs text-[#94A3B8] leading-relaxed">
            Have feedback, a question, or need help with TIVRO Scorebook? Send
            your message directly to{' '}
            <span className="font-semibold text-[#E2E8F0]">
              {SUPPORT_EMAIL}
            </span>
            .
          </p>
        </div>

        {/* Topic Selector */}
        <div className="flex flex-wrap gap-2">
          {TOPICS.map((item) => {
            const active = topic === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTopic(item.id)}
                className={`min-h-[38px] px-3.5 rounded-xl border text-xs font-bold transition-colors ${
                  active
                    ? 'bg-[#16A34A] border-[#22C55E] text-white'
                    : 'bg-[#0B1220] border-[#263859] text-[#CBD5E1] hover:border-[#3A5076]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Message Box */}
        <div className="space-y-1.5">
          <label
            htmlFor="feedback-message"
            className="block text-sm font-semibold text-[#E2E8F0]"
          >
            Your Message
          </label>
          <textarea
            id="feedback-message"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={`Write your ${topic.toLowerCase()} or query here...`}
            className="w-full px-3.5 py-2.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-medium text-[#0F172A] placeholder:text-[#64748B] focus:border-[#22C55E] focus:outline-none resize-y"
          />
        </div>

        {/* Email Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <a
            href={mailtoHref}
            className="min-h-[46px] px-5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Mail className="h-4 w-4" />
            <span>Send via Email</span>
          </a>

          <button
            type="button"
            onClick={() => void handleCopyEmail()}
            className="min-h-[46px] px-4 rounded-xl bg-[#0B1220] hover:bg-[#1B2A44] border border-[#263859] text-sm font-semibold text-[#E2E8F0] inline-flex items-center justify-center gap-2 transition-colors"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#4ADE80]" />
                <span className="text-[#4ADE80]">Email Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-[#94A3B8]" />
                <span className="truncate">{SUPPORT_EMAIL}</span>
              </>
            )}
          </button>
        </div>

        {/* Quick Help FAQ */}
        <div className="pt-4 border-t border-[#1E2E4A] space-y-2.5">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-[#FACC15]" />
            <h3 className="text-sm font-bold text-white">Quick Help</h3>
          </div>
          <div className="space-y-2">
            {HELP_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-xl bg-[#0B1220] border border-[#1E2E4A] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left text-xs sm:text-sm font-semibold text-[#E2E8F0] hover:bg-[#17233B] transition-colors"
                  >
                    <span>{item.q}</span>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-[#94A3B8] shrink-0" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-[#94A3B8] shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <p className="px-3.5 pb-3 text-xs text-[#94A3B8] leading-relaxed">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
