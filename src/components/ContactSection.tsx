import { type FormEvent, useState } from 'react';
import { Check, CheckCircle2, Copy, Loader2, MapPin, Phone, Send } from 'lucide-react';
import { PROFILE } from '../data/portfolioData';
import {
  buildContactEmailPayload,
  buildFormSubmitEndpoint,
  buildMailtoHref,
  formatPhoneHref,
  validateContactForm,
  parseFormSubmitResponse,
} from '../utils/portfolioLogic';
import { DownloadCvButton } from './DownloadCvButton';
import { SocialIconLinks } from './SocialIconLinks';

interface ContactSectionProps {
  onOpenCvPreview: () => void;
}

type SubmitState = 'idle' | 'sending' | 'sent' | 'activation_required' | 'error';

export function ContactSection({ onOpenCvPreview }: ContactSectionProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honey, setHoney] = useState('');
  const [error, setError] = useState('');
  const [submitState, setSubmitState] = useState<SubmitState>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [fallbackHref, setFallbackHref] = useState('');
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitState === 'sending') return;

    const cleanInput = {
      name: name.trim(),
      email: email.trim(),
      subject: subject.trim(),
      message: message.trim(),
    };
    const validation = validateContactForm(cleanInput);
    if (!validation.valid) {
      setError(Object.values(validation.errors)[0] || 'Please check the form fields.');
      setSubmitState('idle');
      return;
    }

    // Silent drop for automated bots that fill the hidden honeypot field
    if (honey.trim()) {
      setError('');
      setSubmitState('sent');
      setStatusMessage(`Your message has been sent to ${PROFILE.email}.`);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      return;
    }

    const mailtoBackup = buildMailtoHref(PROFILE.email, cleanInput);
    setError('');
    setStatusMessage('');
    setFallbackHref(mailtoBackup);
    setSubmitState('sending');

    try {
      const response = await fetch(buildFormSubmitEndpoint(PROFILE.email), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(buildContactEmailPayload(cleanInput)),
      });

      let data: unknown = null;
      try {
        data = await response.json();
      } catch {
        data = null;
      }

      const result = parseFormSubmitResponse(response.ok, data);

      if (result.status === 'sent') {
        setSubmitState('sent');
        setStatusMessage(`Message sent to ${PROFILE.email}! Thanks for reaching out.`);
        setFallbackHref('');
        setName('');
        setEmail('');
        setSubject('');
        setMessage('');
        return;
      }

      if (result.status === 'activation_required') {
        setSubmitState('activation_required');
        setStatusMessage(
          `One-time activation needed: open the FormSubmit confirmation email sent to ${PROFILE.email} (check Spam too) and click "Activate Form", then send again.`
        );
        return;
      }

      setSubmitState('error');
      setError(result.message);
    } catch {
      setSubmitState('error');
      setError('Could not reach the email service right now. You can use your email app below.');
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <section
      id="contact"
      className="reveal-section relative z-10 mx-auto max-w-6xl scroll-mt-20 px-5 pb-24 pt-20 sm:px-8"
    >
      <div className="grid grid-cols-1 gap-10 rounded-[28px] border border-[#E2E2F0] bg-white/90 p-6 sm:p-10 lg:grid-cols-12 lg:gap-12 dark:border-white/[0.08] dark:bg-[#11111B]/90">
        {/* Left Pitch & Direct Details */}
        <div className="flex flex-col justify-between lg:col-span-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#2563EB] dark:text-[#38BDF8]">
              Contact
            </p>
            <h2 className="font-display mt-3 text-3xl font-bold leading-[1.08] tracking-[-0.03em] text-[#111120] sm:text-4xl dark:text-[#F4F4F8]">
              Got an idea or role? <span className="dusk-text">Let&apos;s talk.</span>
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#55556D] dark:text-[#9494AC]">
              Open to internships, collaborative Unity 6 or React Three Fiber projects, and
              front-end engineering work.
            </p>
          </div>

          <div className="mt-8 space-y-4 border-t border-[#E2E2F0] pt-6 text-sm dark:border-white/[0.08]">
            <div className="flex flex-wrap items-center gap-2.5">
              <SocialIconLinks />
              <button
                type="button"
                onClick={handleCopy}
                aria-label="Copy email address"
                title={copied ? 'Copied!' : 'Copy email address'}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E2E2F0] bg-white/85 text-[#55556D] transition-colors hover:border-[#2563EB] hover:text-[#2563EB] dark:border-white/[0.1] dark:bg-[#090910] dark:text-[#9494AC] dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8]"
              >
                {copied ? <Check className="h-4 w-4 text-[#2563EB] dark:text-[#38BDF8]" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>

            <a
              href={formatPhoneHref(PROFILE.phone)}
              className="flex items-center gap-2.5 text-xs text-[#111120] transition-colors hover:text-[#E11D48] sm:text-sm dark:text-[#F4F4F8] dark:hover:text-[#FB7185]"
            >
              <Phone className="h-4 w-4 shrink-0 text-[#E11D48] dark:text-[#FB7185]" />
              <span className="font-mono tabular-nums">{PROFILE.phone}</span>
            </a>

            <div className="flex items-center gap-2.5 text-xs text-[#55556D] sm:text-sm dark:text-[#9494AC]">
              <MapPin className="h-4 w-4 shrink-0 text-[#2563EB] dark:text-[#38BDF8]" />
              <span>{PROFILE.location}</span>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-3">
              <DownloadCvButton
                label="Download CV (PDF)"
                onError={onOpenCvPreview}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#111120] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#2563EB] dark:bg-[#F4F4F8] dark:text-[#090910] dark:hover:bg-[#38BDF8]"
              />
              <button
                type="button"
                onClick={onOpenCvPreview}
                className="inline-flex min-h-[40px] items-center rounded-xl border border-[#E2E2F0] px-4 text-xs font-semibold text-[#111120] transition-colors hover:border-[#E11D48] hover:text-[#E11D48] dark:border-white/10 dark:text-[#F4F4F8] dark:hover:border-[#FB7185] dark:hover:text-[#FB7185]"
              >
                Preview CV
              </button>
            </div>
          </div>
        </div>

        {/* Right Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4 rounded-2xl border border-[#E2E2F0] bg-[#F7F7FC] p-5 sm:p-6 lg:col-span-7 dark:border-white/[0.08] dark:bg-[#090910]/80"
        >
          {/* Honeypot field hidden from human visitors to block spam bots */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="contact-website">Leave this field blank</label>
            <input
              id="contact-website"
              type="text"
              name="_honey"
              value={honey}
              onChange={(e) => setHoney(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="contact-name"
                className="mb-1.5 block text-xs font-semibold text-[#111120] dark:text-[#F4F4F8]"
              >
                Full Name
              </label>
              <input
                id="contact-name"
                name="name"
                type="text"
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                disabled={submitState === 'sending'}
                className="h-11 w-full rounded-xl border border-[#E2E2F0] bg-white px-3.5 text-sm text-[#111120] placeholder:text-[#55556D]/60 focus:border-[#2563EB] focus:outline-none disabled:opacity-60 dark:border-white/10 dark:bg-[#11111B] dark:text-[#F4F4F8] dark:placeholder:text-[#9494AC]/55 dark:focus:border-[#38BDF8]"
              />
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="mb-1.5 block text-xs font-semibold text-[#111120] dark:text-[#F4F4F8]"
              >
                Email Address
              </label>
              <input
                id="contact-email"
                name="email"
                type="email"
                maxLength={160}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                disabled={submitState === 'sending'}
                className="h-11 w-full rounded-xl border border-[#E2E2F0] bg-white px-3.5 text-sm text-[#111120] placeholder:text-[#55556D]/60 focus:border-[#2563EB] focus:outline-none disabled:opacity-60 dark:border-white/10 dark:bg-[#11111B] dark:text-[#F4F4F8] dark:placeholder:text-[#9494AC]/55 dark:focus:border-[#38BDF8]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="contact-subject"
              className="mb-1.5 block text-xs font-semibold text-[#111120] dark:text-[#F4F4F8]"
            >
              Subject
            </label>
            <input
              id="contact-subject"
              name="subject"
              type="text"
              maxLength={180}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Project Inquiry"
              disabled={submitState === 'sending'}
              className="h-11 w-full rounded-xl border border-[#E2E2F0] bg-white px-3.5 text-sm text-[#111120] placeholder:text-[#55556D]/60 focus:border-[#2563EB] focus:outline-none disabled:opacity-60 dark:border-white/10 dark:bg-[#11111B] dark:text-[#F4F4F8] dark:placeholder:text-[#9494AC]/55 dark:focus:border-[#38BDF8]"
            />
          </div>

          <div>
            <label
              htmlFor="contact-message"
              className="mb-1.5 block text-xs font-semibold text-[#111120] dark:text-[#F4F4F8]"
            >
              Message
            </label>
            <textarea
              id="contact-message"
              name="message"
              rows={4}
              maxLength={4000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell me about your project or opportunity..."
              disabled={submitState === 'sending'}
              className="w-full rounded-xl border border-[#E2E2F0] bg-white px-3.5 py-3 text-sm text-[#111120] placeholder:text-[#55556D]/60 focus:border-[#2563EB] focus:outline-none disabled:opacity-60 dark:border-white/10 dark:bg-[#11111B] dark:text-[#F4F4F8] dark:placeholder:text-[#9494AC]/55 dark:focus:border-[#38BDF8]"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#E11D48]/30 bg-[#E11D48]/10 p-3.5 text-xs font-medium text-[#E11D48] dark:border-[#FB7185]/30 dark:bg-[#FB7185]/10 dark:text-[#FB7185]"
            >
              <p>{error}</p>
              {fallbackHref && (
                <a
                  href={fallbackHref}
                  className="mt-1.5 inline-block font-bold text-[#2563EB] underline underline-offset-2 dark:text-[#38BDF8]"
                >
                  Open in your email app instead →
                </a>
              )}
            </div>
          )}

          {submitState === 'sent' && statusMessage && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs font-medium text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{statusMessage}</span>
            </div>
          )}

          {submitState === 'activation_required' && statusMessage && (
            <div
              role="status"
              className="rounded-xl border border-[#2563EB]/30 bg-[#2563EB]/10 p-3.5 text-xs leading-relaxed text-[#111120] dark:border-[#38BDF8]/30 dark:bg-[#38BDF8]/10 dark:text-[#F4F4F8]"
            >
              <p>{statusMessage}</p>
              {fallbackHref && (
                <a
                  href={fallbackHref}
                  className="mt-1.5 inline-block font-bold text-[#2563EB] underline underline-offset-2 dark:text-[#38BDF8]"
                >
                  Or open in your email app right now →
                </a>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitState === 'sending'}
            className="dusk-bg inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-6 text-sm font-bold text-white shadow-sm transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto dark:text-[#090910]"
          >
            {submitState === 'sending' ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Sending…</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Send Email</span>
              </>
            )}
          </button>
        </form>
      </div>
    </section>
  );
}
