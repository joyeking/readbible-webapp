import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { appPaths } from '../routes/paths';
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Mail,
  MessageCircle,
  HelpCircle,
  Shield,
  FileText,
  ExternalLink,
  Search,
  Bookmark,
  Palette,
  Smartphone,
} from 'lucide-react';

/* â”€â”€ tiny accordion â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function Accordion({ items }) {
  const [openIndex, setOpenIndex] = useState(null);

  return (
    <div className='help-accordion'>
      {items.map((item, i) => {
        const isOpen = openIndex === i;
        return (
          <div key={i} className={`help-accordion-item ${isOpen ? 'is-open' : ''}`}>
            <button
              type='button'
              className='help-accordion-trigger'
              onClick={() => setOpenIndex(isOpen ? null : i)}
              aria-expanded={isOpen}
            >
              <span>{item.title}</span>
              {isOpen ? <ChevronDown size={16} aria-hidden='true' /> : <ChevronRight size={16} aria-hidden='true' />}
            </button>
            {isOpen ? <div className='help-accordion-body'>{item.body}</div> : null}
          </div>
        );
      })}
    </div>
  );
}

/* â”€â”€ quick-start card â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function QuickStartCard({ icon: Icon, title, description }) {
  return (
    <article className='help-quick-card'>
      <span className='help-quick-icon'>
        <Icon size={20} aria-hidden='true' />
      </span>
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    </article>
  );
}

/* â”€â”€ main page â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
const SUPPORT_EMAIL = 'joyeassefa21@gmail.com';
const MAILTO_LINK = `mailto:${SUPPORT_EMAIL}?subject=ReadBible%20Help%20Request&body=Hi%20ReadBible%20team%2C%0A%0APlease%20describe%20your%20question%20or%20issue%20below%3A%0A%0A`;

const FAQ_ITEMS = [
  {
    title: 'How do I jump to a specific verse?',
    body: (
      <p>
        Type a reference like <strong>John 3:16</strong> or <strong>Psalm 23</strong> into the search bar at the top of the reader panel, then press Enter. The app will navigate straight to that verse.
      </p>
    ),
  },
  {
    title: 'How do I bookmark or highlight a verse?',
    body: (
      <p>
        Tap or click any verse number in the reader. A small action bar will appear with options to <strong>bookmark</strong>, <strong>highlight</strong> (choose a colour), or <strong>add a note</strong>. Everything is saved automatically to your browser.
      </p>
    ),
  },
  {
    title: 'Where are my bookmarks and notes?',
    body: (
      <p>
        Open <strong>Bookmarks / Highlights</strong> or <strong>Notes</strong> from the sidebar. All your saved items are listed there with the verse reference and preview. Click any item to jump back to it in the reader.
      </p>
    ),
  },
  {
    title: 'How do I sync across devices?',
    body: (
      <p>
        Sign in with your email and password (or passkey) from the profile menu. Once signed in, your bookmarks, highlights, notes, and reading progress sync automatically via cloud storage. You can also use <strong>Save cloud sync</strong> and <strong>Load cloud sync</strong> from the Settings page to manage this manually.
      </p>
    ),
  },
  {
    title: 'Can I change the font or theme?',
    body: (
      <p>
        Yes. Open <strong>Settings</strong> from the sidebar or the profile menu. You can switch between light and dark mode, change the reader font size, pick a font family, and choose a reader colour theme.
      </p>
    ),
  },
  {
    title: 'How do reading plans work?',
    body: (
      <p>
        Go to <strong>Reading Plans</strong> in the sidebar. You can pick a built-in plan or create a custom one by choosing a book and a day limit. Each day you mark as done tracks your progress. Enable notifications to get a daily reminder.
      </p>
    ),
  },
  {
    title: 'Is my data private?',
    body: (
      <p>
        ReadBible does <strong>not</strong> use analytics, advertising, or tracking cookies. Your reading data stays in your browser unless you sign in and enable cloud sync. See the full <strong>Privacy Policy</strong> below for details.
      </p>
    ),
  },
  {
    title: 'What Bible translations are available?',
    body: (
      <p>
        The web app ships with several translations including KJV, WEB, ASV, BBE, Darby, and Brenton (all public domain). NIV text is copyright Biblica, Inc. and is included for personal use. Additional translations may be added over time.
      </p>
    ),
  },
];

export default function HelpPage() {
  const navigate = useNavigate();

  return (
    <section className='help-page'>
      {/* â”€â”€ back button â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <button
        type='button'
        className='page-secondary-btn help-back-btn'
        onClick={() => navigate(appPaths.home)}
        aria-label='Back to home'
      >
        <ArrowLeft size={15} aria-hidden='true' />
        Back to Home
      </button>

      {/* â”€â”€ header â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <header className='page-header-row'>
        <div>
          <div className='page-eyebrow'>Support</div>
          <h1>Help &amp; Support</h1>
          <p>Everything you need to get the most out of ReadBible.</p>
        </div>
      </header>

      {/* â”€â”€ contact card â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section className='help-contact-card'>
        <div className='help-contact-icon'>
          <Mail size={22} aria-hidden='true' />
        </div>
        <div className='help-contact-copy'>
          <h2>Need help?</h2>
          <p>
            Send us an email and we will get back to you as soon as possible.
          </p>
          <a
            className='page-primary-btn help-contact-btn'
            href={MAILTO_LINK}
            target='_blank'
            rel='noopener noreferrer'
          >
            <Mail size={15} aria-hidden='true' />
            Email {SUPPORT_EMAIL}
            <ExternalLink size={13} aria-hidden='true' />
          </a>
        </div>
      </section>

      {/* â”€â”€ quick start â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section className='page-section'>
        <div className='page-section-heading'>
          <h2>Getting Started</h2>
        </div>
        <div className='help-quick-grid'>
          <QuickStartCard
            icon={Search}
            title='Search any verse'
            description='Type a reference like John 3:16 in the search bar and press Enter to jump straight there.'
          />
          <QuickStartCard
            icon={Bookmark}
            title='Save what matters'
            description='Tap a verse to bookmark, highlight, or note it. Everything saves automatically in your browser.'
          />
          <QuickStartCard
            icon={BookOpen}
            title='Pick a translation'
            description='Switch between KJV, WEB, ASV, and more from the reader toolbar or Settings page.'
          />
          <QuickStartCard
            icon={Smartphone}
            title='Sync across devices'
            description='Sign in to keep your notes, highlights, and reading position in sync with the desktop app.'
          />
        </div>
      </section>

      {/* â”€â”€ FAQ â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section className='page-section'>
        <div className='page-section-heading'>
          <h2>Frequently Asked Questions</h2>
        </div>
        <Accordion items={FAQ_ITEMS} />
      </section>

      {/* â”€â”€ privacy policy (collapsed) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section className='page-section'>
        <div className='page-section-heading'>
          <h2>Privacy Policy</h2>
        </div>
        <Accordion
          items={[
            {
              title: 'Full Privacy Policy',
              body: (
                <div className='help-policy-text'>
                  <p><strong>Effective date:</strong> August 2024</p>

                  <h3>1. Overview</h3>
                  <p>
                    ReadBible is a free Bible reader. We are committed to respecting
                    your privacy. This policy explains what data the app handles and how it is
                    stored.
                  </p>

                  <h3>2. Data We Collect</h3>
                  <p>ReadBible collects <strong>no personal data by default</strong>. Specifically:</p>
                  <ul>
                    <li><strong>No analytics or tracking.</strong> We do not use Google Analytics, Facebook Pixel, Mixpanel, or any other analytics or advertising service.</li>
                    <li><strong>No tracking cookies.</strong> The app does not set any cookies for tracking or advertising purposes.</li>
                    <li><strong>No device fingerprinting.</strong> We do not collect or compute device fingerprints.</li>
                    <li><strong>No server logs of your reading activity.</strong> Bible text is served from a static API; your individual reading behaviour is not logged on our servers.</li>
                  </ul>

                  <h3>3. Local Browser Storage</h3>
                  <p>
                    When you use ReadBible, the following data is stored <strong>locally in your
                    browser</strong> (on your device only):
                  </p>
                  <ul>
                    <li>Reading position (book, chapter, verse, translation)</li>
                    <li>Bookmarks, highlights, and verse notes</li>
                    <li>Chapter bookmarks, chapter notes, and chapter likes</li>
                    <li>Reading plan progress and plan library</li>
                    <li>Prayer list items</li>
                    <li>Reader preferences (theme, font size, font family)</li>
                    <li>Tab state and sidebar settings</li>
                    <li>Notification reminder state</li>
                    <li>Bible chapter cache (for faster loading)</li>
                  </ul>
                  <p>
                    This data never leaves your device unless you explicitly sign in and enable
                    cloud sync (see below).
                  </p>

                  <h3>4. Cloud Sync (Optional Account)</h3>
                  <p>
                    If you create an account and sign in, ReadBible can sync the following data to
                    a secure cloud database so it follows you across devices:
                  </p>
                  <ul>
                    <li>Bookmarks, highlights, and notes</li>
                    <li>Reading progress (current book, chapter, verse)</li>
                    <li>Reading plan library</li>
                    <li>A memory snapshot containing reader preferences and tab state</li>
                  </ul>
                  <p>
                    Your account is identified by an email address and a hashed password (or
                    passkey). We never sell, share, or access your cloud data except to deliver
                    the sync feature to you.
                  </p>
                  <p>
                    You can delete your account and all associated data at any time by contacting
                    us at <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
                  </p>

                  <h3>5. Third-Party Services</h3>
                  <ul>
                    <li><strong>Supabase</strong> â€” Used for account authentication and optional cloud sync. Supabase's privacy policy applies to data stored on their platform.</li>
                    <li><strong>Cloudflare Workers</strong> â€” Used to host the API that serves Bible text. No personal data is sent to this API beyond the Bible reference you request.</li>
                  </ul>

                  <h3>6. Bible Content</h3>
                  <p>
                    Bible translations bundled with ReadBible carry their own licences. Public
                    domain translations (KJV, WEB, ASV, BBE, Darby, Brenton) are free to use.
                    NIV text is copyright &copy; Biblica, Inc. and is included for personal,
                    non-commercial use only. For study or citation, always verify against a
                    printed edition.
                  </p>

                  <h3>7. Children's Privacy</h3>
                  <p>
                    ReadBible does not knowingly collect data from children under 13. The app
                    does not require an account and collects no personal information by default.
                  </p>

                  <h3>8. Changes to This Policy</h3>
                  <p>
                    If this privacy policy changes, the updated version will be published in the
                    app and on our repository. Continued use of the app after changes constitutes
                    acceptance of the updated policy.
                  </p>

                  <h3>9. Contact</h3>
                  <p>
                    Questions about this policy? Email us at{' '}
                    <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
                  </p>
                </div>
              ),
            },
          ]}
        />
      </section>

      {/* â”€â”€ terms / about (collapsed) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section className='page-section'>
        <div className='page-section-heading'>
          <h2>Terms &amp; About</h2>
        </div>
        <Accordion
          items={[
            {
              title: 'Terms of Use',
              body: (
                <div className='help-policy-text'>
                  <p><strong>Effective date:</strong> August 2024</p>

                  <p>
                    ReadBible is provided free of charge, as-is, under the MIT License. By using
                    this app you agree to the following:
                  </p>

                  <ul>
                    <li>The app is for <strong>personal, non-commercial</strong> Bible reading and study.</li>
                    <li>Bible text is provided for convenience; always verify against a printed edition for academic or citation purposes.</li>
                    <li>We do not guarantee uninterrupted availability. The app may be updated or temporarily unavailable.</li>
                    <li>You are responsible for backing up your data. Use the Export / Import memory feature in Settings for backups.</li>
                    <li>The MIT Licence (found in the project repository) governs all use of the application code.</li>
                  </ul>

                  <p>
                    Bible translations carry their own licences. See the README or the{' '}
                    <strong>About</strong> section in the sidebar for full attribution details.
                  </p>
                </div>
              ),
            },
            {
              title: 'About ReadBible',
              body: (
                <div className='help-policy-text'>
                  <p>
                    ReadBible is free software released under the MIT Licence, based on an
                    MIT-licensed Bible reader.
                  </p>
                  <p>
                    Bible translations are provided under their own licences. KJV, WEB, ASV, BBE,
                    Darby, and Brenton are public domain. NIV text is copyright &copy; Biblica, Inc.
                    and is included for personal use.
                  </p>
                  <p>
                    Fonts: Lato and Playfair Display (SIL Open Font Licence).
                  </p>
                  <p className='help-policy-muted'>
                    This app comes with no warranty. Scripture is provided for personal reading;
                    verify against a printed edition for study and citation.
                  </p>
                </div>
              ),
            },
          ]}
        />
      </section>

      {/* â”€â”€ community / links â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
      <section className='page-section'>
        <div className='page-section-heading'>
          <h2>More Resources</h2>
        </div>
        <div className='help-links-grid'>
          <a
            className='help-link-card'
            href='https://github.com/joyeking/readbible'
            target='_blank'
            rel='noopener noreferrer'
          >
            <MessageCircle size={18} aria-hidden='true' />
            <span>View source on GitHub</span>
            <ExternalLink size={13} aria-hidden='true' />
          </a>
          <a
            className='help-link-card'
            href={MAILTO_LINK}
            target='_blank'
            rel='noopener noreferrer'
          >
            <Mail size={18} aria-hidden='true' />
            <span>Contact support</span>
            <ExternalLink size={13} aria-hidden='true' />
          </a>
        </div>
      </section>
    </section>
  );
}

