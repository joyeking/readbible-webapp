import React, { useMemo, useState } from 'react';
import { CheckCircle2, Pause, Play, Plus, RotateCcw, Timer, Undo2 } from 'lucide-react';

const DEFAULT_PRAYER_SECONDS = 10 * 60;
const PRAYER_STORAGE_KEY = 'readbible.web-prayers.v1';
const DEFAULT_PRAYERS = [
  { id: 'prayer-1', title: 'Family peace', detail: 'Pray for grace and rest this week.', answered: false },
  { id: 'prayer-2', title: 'Study focus', detail: 'Pray for discipline and understanding in Scripture.', answered: false },
];

function formatTimer(totalSeconds) {
  const safe = Math.max(0, totalSeconds || 0);
  const hours = Math.floor(safe / 3600)
    .toString()
    .padStart(2, '0');
  const minutes = Math.floor((safe % 3600) / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (safe % 60).toString().padStart(2, '0');
  return { hours, minutes, seconds };
}

export default function PrayerPage() {
  const [seconds, setSeconds] = useState(DEFAULT_PRAYER_SECONDS);
  const [running, setRunning] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState({ title: '', detail: '' });
  const [items, setItems] = useState(() => {
    if (typeof window === 'undefined' || !window.localStorage) {
      return DEFAULT_PRAYERS;
    }
    try {
      const parsed = JSON.parse(window.localStorage.getItem(PRAYER_STORAGE_KEY) || 'null');
      return Array.isArray(parsed) ? parsed : DEFAULT_PRAYERS;
    } catch (error) {
      return DEFAULT_PRAYERS;
    }
  });
  const timer = formatTimer(seconds);
  const activeItems = useMemo(() => items.filter(item => !item.answered), [items]);
  const answeredItems = useMemo(() => items.filter(item => item.answered), [items]);

  React.useEffect(() => {
    if (!running) {
      return undefined;
    }
    const interval = window.setInterval(() => {
      setSeconds(prev => {
        const next = Math.max(0, prev - 1);
        if (next === 0) {
          setRunning(false);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running]);

  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(PRAYER_STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  function savePrayer() {
    const title = draft.title.trim();
    if (!title) {
      return;
    }
    setItems(prev => [{ id: `prayer-${Date.now()}`, title, detail: draft.detail.trim(), answered: false }, ...prev]);
    setDraft({ title: '', detail: '' });
    setShowForm(false);
  }

  function renderPrayerList(list, emptyText) {
    if (!list.length) {
      return <div className='page-empty-state'>{emptyText}</div>;
    }
    return (
      <div className='prayer-list-grid'>
        {list.map(item => (
          <article key={item.id} className={`prayer-item-card ${item.answered ? 'is-answered' : ''}`}>
            <div>
              <h3>{item.title}</h3>
              {item.detail ? <p>{item.detail}</p> : null}
            </div>
            <button
              type='button'
              className='page-secondary-btn'
              onClick={() => setItems(prev => prev.map(entry => (entry.id === item.id ? { ...entry, answered: !entry.answered } : entry)))}
            >
              {item.answered ? <Undo2 size={15} aria-hidden='true' /> : <CheckCircle2 size={15} aria-hidden='true' />}
              {item.answered ? 'Move active' : 'Mark answered'}
            </button>
          </article>
        ))}
      </div>
    );
  }

  return (
    <section className='prayer-page'>
      <header className='page-header-row'>
        <div>
          <div className='prayer-title-row'>
            <span className='saved-heading-icon is-large' aria-hidden='true'>
              <Timer size={20} />
            </span>
            <div>
              <div className='page-eyebrow'>Prayer</div>
              <h1>Prayer List</h1>
              <p>Keep active prayers close and move answered ones into their own section.</p>
            </div>
          </div>
        </div>
        <div className='prayer-header-actions'>
          <div className='saved-hero-stat prayer-stat'>
            <strong>{activeItems.length}</strong>
            <span>active</span>
          </div>
          <div className='saved-hero-stat prayer-stat'>
            <strong>{answeredItems.length}</strong>
            <span>answered</span>
          </div>
        </div>
        <button type='button' className='page-primary-btn' onClick={() => setShowForm(prev => !prev)} title='Add prayer'>
          <Plus size={15} aria-hidden='true' />
          Add prayer
        </button>
      </header>

      <section className='prayer-timer-panel'>
        <div className='prayer-timer-copy'>
          <span className='saved-heading-icon' aria-hidden='true'>
            <Timer size={18} />
          </span>
          <div>
            <h2>Prayer Timer</h2>
            <p>{running ? 'Timer is running.' : 'Settle in before you start.'}</p>
          </div>
        </div>
        <div className='flip-clock'>
          <div className='flip-group'>
            <span>HRS</span>
            <div className='flip-digits'>
              <strong>{timer.hours[0]}</strong>
              <strong>{timer.hours[1]}</strong>
            </div>
          </div>
          <div className='flip-group'>
            <span>MIN</span>
            <div className='flip-digits'>
              <strong>{timer.minutes[0]}</strong>
              <strong>{timer.minutes[1]}</strong>
            </div>
          </div>
          <div className='flip-group'>
            <span>SEC</span>
            <div className='flip-digits'>
              <strong>{timer.seconds[0]}</strong>
              <strong>{timer.seconds[1]}</strong>
            </div>
          </div>
        </div>
        <div className='page-action-row'>
          <button type='button' className='page-secondary-btn' onClick={() => setRunning(prev => !prev)} title={running ? 'Pause timer' : 'Start timer'}>
            {running ? <Pause size={15} aria-hidden='true' /> : <Play size={15} aria-hidden='true' />}
            {running ? 'Pause' : 'Start'}
          </button>
          <button
            type='button'
            className='page-secondary-btn'
            title='Reset timer'
            onClick={() => {
              setRunning(false);
              setSeconds(DEFAULT_PRAYER_SECONDS);
            }}
          >
            <RotateCcw size={15} aria-hidden='true' />
            Reset
          </button>
        </div>
      </section>

      {showForm ? (
        <section className='page-form-panel'>
          <input
            type='text'
            value={draft.title}
            aria-label='Prayer title'
            placeholder='Prayer title'
            onChange={event => setDraft(prev => ({ ...prev, title: event.target.value }))}
          />
          <textarea
            rows='3'
            value={draft.detail}
            aria-label='Prayer details'
            placeholder='Details (optional)'
            onChange={event => setDraft(prev => ({ ...prev, detail: event.target.value }))}
          />
          <div className='page-action-row'>
            <button type='button' className='page-primary-btn' onClick={savePrayer}>
              Save
            </button>
            <button type='button' className='page-secondary-btn' onClick={() => setShowForm(false)}>
              Cancel
            </button>
          </div>
        </section>
      ) : null}

      <section className='page-section'>
        <div className='page-section-heading'>
          <h2>Active Prayers</h2>
          <span>{activeItems.length}</span>
        </div>
        {renderPrayerList(activeItems, 'No active prayer requests.')}
      </section>

      <section className='page-section'>
        <div className='page-section-heading'>
          <h2>Answered Prayers</h2>
          <span>{answeredItems.length}</span>
        </div>
        {renderPrayerList(answeredItems, 'Answered prayers will appear here.')}
      </section>
    </section>
  );
}
