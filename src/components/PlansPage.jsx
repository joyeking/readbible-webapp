import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BellOff,
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  NotebookPen,
  Palette,
  Pencil,
  Plus,
  X,
} from 'lucide-react';
import { getBookByValue, getPlanTheme } from '../data/catalog.js';
import {
  addDays,
  formatPlanDate,
  formatTime,
  getCalendarDays,
  getChapterRangeForDay,
  getDateKey,
  getDayIndexForDate,
  getMonthLabel,
  getPlanProgress,
  getPlanStreak,
  getTodayReading,
  getWeekdayLabels,
  isPlanFinished,
  normalizePlan,
  parseDateKey,
} from '../lib/planUtils.js';

const READING_PLAN_COLORS = [
  '#a54201',
  '#063921',
  '#70892e',
  '#837627',
  '#3b6c8e',
  '#5b4a7a',
  '#7a4a5b',
  '#6b5a4a',
  '#4a7a6b',
  '#8e3b3b',
  '#3b4a7a',
  '#7a3b5b',
];

function getPlanTitle(plan) {
  return plan.title || `${getBookByValue(plan.bookValue).name} Journey`;
}

function getPlanMeta(plan) {
  const book = getBookByValue(plan.bookValue);
  return `${plan.dayLimit} days - ${book.name}`;
}

export default function PlansPage({
  books,
  plans,
  notificationPermission,
  onCreatePlan,
  onPlanColor,
  onOpenPlan,
  onOpenPlanDay,
  onFinishPlan,
  onUpdatePlan,
  onMarkPlanDay,
  onSavePlanNote,
  onUpdatePlanReminder,
  onEnableNotifications,
  onShowNotice,
}) {
  const [showCreator, setShowCreator] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [planDraftBook, setPlanDraftBook] = useState(books[0]?.value || 'Gen');
  const [planDraftDays, setPlanDraftDays] = useState('21');
  const [planDraftTitle, setPlanDraftTitle] = useState('');
  const [planDraftStart, setPlanDraftStart] = useState(getDateKey());
  const [planDraftReminderTime, setPlanDraftReminderTime] = useState('08:00');
  const [planDraftReminderEnabled, setPlanDraftReminderEnabled] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState(null);
  const [colorPickerOpen, setColorPickerOpen] = useState(null);
  const [viewMonth, setViewMonth] = useState(() => new Date());
  const [noteDrafts, setNoteDrafts] = useState({});

  const selectedPlan = useMemo(
    () => (selectedPlanId ? plans.find(plan => plan.id === selectedPlanId) || null : null),
    [plans, selectedPlanId],
  );
  const normalizedPlans = useMemo(() => plans.map(normalizePlan), [plans]);

  useEffect(() => {
    if (selectedPlanId && !plans.some(plan => plan.id === selectedPlanId)) {
      setSelectedPlanId(null);
    }
  }, [plans, selectedPlanId]);

  const selectedNormalized = selectedPlan ? normalizePlan(selectedPlan) : null;

  const creatorBook = getBookByValue(planDraftBook);

  function openPlan(plan) {
    if (onOpenPlan) {
      onOpenPlan(plan);
    }
  }

  function openPlanToday(plan) {
    const today = getTodayReading(plan);
    if (!today) {
      onShowNotice('This plan has already finished.');
      return;
    }
    onOpenPlanDay(plan, today.dateKey);
  }

  function toggleMarkDay(plan, dateKey, done) {
    onMarkPlanDay(plan.id, dateKey, done);
    onShowNotice(done ? `Marked ${formatPlanDate(parseDateKey(dateKey))} as read.` : 'Reading unmarked.');
  }

  function toggleReminder(plan) {
    const nextEnabled = !plan.remindersEnabled;
    if (nextEnabled && notificationPermission !== 'granted') {
      onEnableNotifications().then(permission => {
        if (permission === 'granted') {
          onUpdatePlanReminder(plan.id, { remindersEnabled: true });
          onShowNotice('Reading reminder enabled.');
        }
      });
      return;
    }
    onUpdatePlanReminder(plan.id, { remindersEnabled: nextEnabled });
    onShowNotice(nextEnabled ? 'Reading reminder enabled.' : 'Reading reminder disabled.');
  }

  function createPlan() {
    const parsedDays = parseInt(planDraftDays, 10);
    if (!creatorBook || !Number.isFinite(parsedDays) || parsedDays < 1) {
      onShowNotice('Choose a Bible book and a day limit.');
      return;
    }
    if (editingPlanId) {
      onUpdatePlan(editingPlanId, {
        bookValue: creatorBook.value,
        dayLimit: Math.min(365, parsedDays),
        startDate: planDraftStart,
        reminderTime: planDraftReminderTime,
        remindersEnabled: planDraftReminderEnabled,
        title: planDraftTitle.trim() || undefined,
      });
      setShowCreator(false);
      setEditingPlanId(null);
      setPlanDraftTitle('');
      setPlanDraftReminderEnabled(false);
      onShowNotice('Reading plan updated.');
      return;
    }
    onCreatePlan({
      bookValue: creatorBook.value,
      dayLimit: Math.min(365, parsedDays),
      startDate: planDraftStart,
      reminderTime: planDraftReminderTime,
      remindersEnabled: planDraftReminderEnabled,
      title: planDraftTitle.trim() || undefined,
    });
    setShowCreator(false);
    setPlanDraftTitle('');
    setPlanDraftReminderEnabled(false);
    onShowNotice('Reading plan created. It will show up in your plans below.');
  }

  function startEditPlan(plan) {
    setPlanDraftBook(plan.bookValue);
    setPlanDraftDays(String(plan.dayLimit));
    setPlanDraftTitle(plan.title && plan.title !== `${getBookByValue(plan.bookValue).name} Journey` ? plan.title : '');
    setPlanDraftStart(plan.startDate);
    setPlanDraftReminderTime(plan.reminderTime || '08:00');
    setPlanDraftReminderEnabled(plan.remindersEnabled);
    setEditingPlanId(plan.id);
    setShowCreator(true);
  }

  function cancelCreator() {
    setShowCreator(false);
    setEditingPlanId(null);
    setPlanDraftTitle('');
    setPlanDraftReminderEnabled(false);
  }

  function handlePlanColor(plan, color) {
    onPlanColor(plan.id, color);
    setColorPickerOpen(null);
  }

  return (
    <div className='rb-dashboard rb-dashboard-plans plans-page'>
      <div className='rb-dashboard-center plans-page-center'>
        <section className='home-section home-section-plans plans-shell'>
          <header className='plans-header'>
            <div className='plans-header-copy'>
              <span className='home-section-eyebrow'>Bible plans</span>
              <h2 className='home-section-title'>Reading Plans</h2>
              <p className='home-section-subtitle'>
                Schedule a Bible book across days, track your daily reading, set reminders, and attach notes.
              </p>
            </div>
            <button type='button' className='home-plan-create-btn plans-create-btn' onClick={() => {
              setEditingPlanId(null);
              setShowCreator(open => !open);
            }}>
              <Plus className='ui-icon' aria-hidden='true' />
              <span>Create plan</span>
            </button>
          </header>

          {showCreator ? (
            <div className='plans-creator home-plan-creator'>
              <div className='plans-creator-title'>
                {editingPlanId ? (
                  <Pencil className='ui-icon' aria-hidden='true' />
                ) : (
                  <CalendarDays className='ui-icon' aria-hidden='true' />
                )}
                <strong>{editingPlanId ? 'Edit reading plan' : 'New reading plan'}</strong>
              </div>
              <div className='home-plan-creator-grid plans-creator-grid'>
                <label className='home-plan-field'>
                  <span>Bible book</span>
                  <select value={planDraftBook} onChange={event => setPlanDraftBook(event.target.value)}>
                    {books.map(book => (
                      <option key={book.value} value={book.value}>
                        {book.name} ({book.total} chapters)
                      </option>
                    ))}
                  </select>
                </label>
                <label className='home-plan-field'>
                  <span>Title (optional)</span>
                  <input
                    type='text'
                    value={planDraftTitle}
                    onChange={event => setPlanDraftTitle(event.target.value)}
                    placeholder={`${creatorBook.name} Journey`}
                  />
                </label>
                <label className='home-plan-field'>
                  <span>Day limit</span>
                  <input
                    type='number'
                    min='1'
                    max='365'
                    value={planDraftDays}
                    onChange={event => setPlanDraftDays(event.target.value)}
                    placeholder='21'
                  />
                </label>
                <label className='home-plan-field'>
                  <span>Start date</span>
                  <input
                    type='date'
                    value={planDraftStart}
                    onChange={event => setPlanDraftStart(event.target.value)}
                  />
                </label>
                <label className='home-plan-field'>
                  <span>Daily reminder time</span>
                  <input
                    type='time'
                    value={planDraftReminderTime}
                    onChange={event => setPlanDraftReminderTime(event.target.value)}
                  />
                </label>
                <label className='plans-toggle-field'>
                  <span>
                    <Bell className='ui-icon' aria-hidden='true' />
                    Enable daily reminder
                  </span>
                  <input
                    type='checkbox'
                    checked={planDraftReminderEnabled}
                    onChange={event => setPlanDraftReminderEnabled(event.target.checked)}
                  />
                </label>
              </div>
              <div className='home-plan-creator-actions plans-creator-actions'>
                <button type='button' className='home-plan-create-btn' onClick={createPlan}>
                  {editingPlanId ? 'Save changes' : 'Create plan'}
                </button>
                <button type='button' className='home-plan-create-btn is-ghost' onClick={cancelCreator}>
                  Cancel
                </button>
              </div>
            </div>
          ) : null}

          {notificationPermission !== 'granted' ? (
            <div className='plans-notice plans-notice-permission'>
              <BellOff className='ui-icon' aria-hidden='true' />
              <span>
                System notifications are not enabled. Enable them to receive OS-level reading reminders even while this
                page is in the background.
              </span>
              {notificationPermission === 'default' ? (
                <button type='button' className='plans-notice-btn' onClick={onEnableNotifications}>
                  Enable notifications
                </button>
              ) : null}
            </div>
          ) : null}

          <div className='home-plan-row plans-card-row'>
            {normalizedPlans.map(plan => (
              <article
                key={plan.id}
                className={`home-plan-card plans-card ${selectedPlanId === plan.id ? 'is-selected' : ''} ${
                  plan.finished ? 'is-finished' : ''
                }`}
                style={getPlanTheme(plan.color)}
                onClick={() => setSelectedPlanId(plan.id)}
              >
                <div className='home-plan-book'>{getBookByValue(plan.bookValue).name}</div>
                <div className='home-plan-body'>
                  <div className='plans-card-top'>
                    <div className='plans-card-title-wrap'>
                      <div className='home-plan-title'>{getPlanTitle(plan)}</div>
                      <div className='home-plan-meta'>{getPlanMeta(plan)}</div>
                    </div>
                    <div className='plans-card-actions'>
                      <button
                        type='button'
                        className={`plans-card-icon-btn plans-card-color-btn ${
                          colorPickerOpen === plan.id ? 'is-open' : ''
                        }`}
                        title={colorPickerOpen === plan.id ? 'Close color picker' : 'Change plan color'}
                        aria-label={colorPickerOpen === plan.id ? 'Close color picker' : 'Change plan color'}
                        aria-expanded={colorPickerOpen === plan.id}
                        onClick={event => {
                          event.stopPropagation();
                          setColorPickerOpen(prev => (prev === plan.id ? null : plan.id));
                        }}
                      >
                        <Palette size={15} aria-hidden='true' />
                      </button>
                    </div>
                  </div>
                  <div className='plans-card-badges'>
                    <StreakBadge plan={plan} />
                    {plan.finished ? (
                      <span className='plans-badge plans-badge-finished'>
                        <Check size={12} aria-hidden='true' />
                        Finished
                      </span>
                    ) : null}
                    {plan.remindersEnabled ? (
                      <span className='plans-badge plans-badge-reminder'>
                        <Bell size={12} aria-hidden='true' />
                        {formatTime(plan.reminderTime)}
                      </span>
                    ) : null}
                  </div>
                  <PlanProgress plan={plan} />
                  {colorPickerOpen === plan.id ? (
                    <div className='home-plan-color-row'>
                      {READING_PLAN_COLORS.map(color => (
                        <button
                          key={`${plan.id}-${color}`}
                          type='button'
                          className={`home-plan-color-swatch ${plan.color === color ? 'is-selected' : ''}`}
                          style={{ background: color }}
                          title='Choose plan color'
                          aria-label='Choose plan color'
                          onClick={event => {
                            event.stopPropagation();
                            handlePlanColor(plan, color);
                          }}
                        />
                      ))}
                    </div>
                  ) : null}
                  <div className='plans-card-cta'>
                    <button
                      type='button'
                      className='plans-card-cta-btn'
                      onClick={event => {
                        event.stopPropagation();
                        openPlanToday(plan);
                      }}
                    >
                      <BookOpen className='ui-icon' aria-hidden='true' />
                      Read
                    </button>
                    <button
                      type='button'
                      className='plans-card-cta-btn is-ghost'
                      onClick={event => {
                        event.stopPropagation();
                        setSelectedPlanId(plan.id);
                      }}
                    >
                      Calendar
                    </button>
                  </div>
                  <div className='plans-card-bottom'>
                    <button
                      type='button'
                      className='plans-card-icon-btn plans-card-edit-btn'
                      title='Edit plan'
                      aria-label='Edit plan'
                      onClick={event => {
                        event.stopPropagation();
                        startEditPlan(plan);
                      }}
                    >
                      <Pencil size={15} aria-hidden='true' />
                    </button>
                    <button
                      type='button'
                      className={`plans-card-icon-btn plans-card-finish-btn ${plan.finished ? 'is-finished' : ''}`}
                      title={plan.finished ? 'Unmark as finished' : 'Mark as finished'}
                      aria-label={plan.finished ? 'Unmark as finished' : 'Mark as finished'}
                      onClick={event => {
                        event.stopPropagation();
                        onFinishPlan(plan.id);
                      }}
                    >
                      <Check size={15} aria-hidden='true' />
                    </button>
                  </div>
                </div>
              </article>
            ))}

            <button type='button' className='home-plan-card home-plan-card-create plans-card plans-card-create' onClick={() => {
              setEditingPlanId(null);
              setShowCreator(open => !open);
            }}>
              <div className='home-plan-book home-plan-book-create'>
                <Plus className='ui-icon' aria-hidden='true' />
                Create a plan
              </div>
              <div className='home-plan-body'>
                <div className='home-plan-meta'>Pick a Bible book, a day limit, a start date, and a reminder time.</div>
              </div>
            </button>
          </div>

          {selectedNormalized ? (
            <PlanDetail
              plan={selectedNormalized}
              notificationPermission={notificationPermission}
              onOpenPlanDay={onOpenPlanDay}
              onMarkPlanDay={onMarkPlanDay}
              onSavePlanNote={onSavePlanNote}
              onUpdatePlanReminder={onUpdatePlanReminder}
              onEnableNotifications={onEnableNotifications}
              onShowNotice={onShowNotice}
              viewMonth={viewMonth}
              setViewMonth={setViewMonth}
              noteDrafts={noteDrafts}
              setNoteDrafts={setNoteDrafts}
            />
          ) : (
            <div className='plans-page-empty'>
              <CalendarDays className='ui-icon' aria-hidden='true' />
              <span>
                Select a plan to open its reading calendar, mark days complete, set reminders, and attach notes.
              </span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function PlanProgress({ plan }) {
  const progress = getPlanProgress(plan);
  return (
    <div className='plans-progress'>
      <div className='plans-progress-track'>
        <div className='plans-progress-fill' style={{ width: `${progress.percent}%` }} />
      </div>
      <span className='plans-progress-label'>{progress.percent}%</span>
    </div>
  );
}

function StreakBadge({ plan }) {
  const streak = getPlanStreak(plan);
  if (!streak.current) {
    return null;
  }
  return (
    <span className='plans-badge plans-badge-streak'>
      <Flame size={12} aria-hidden='true' />
      {streak.current} day streak
    </span>
  );
}

function PlanDetail({
  plan,
  notificationPermission,
  onOpenPlanDay,
  onMarkPlanDay,
  onSavePlanNote,
  onUpdatePlanReminder,
  onEnableNotifications,
  onShowNotice,
  viewMonth,
  setViewMonth,
  noteDrafts,
  setNoteDrafts,
}) {
  const progress = getPlanProgress(plan);
  const streak = getPlanStreak(plan);
  const today = getTodayReading(plan);
  const calendar = getCalendarDays(plan, viewMonth);
  const finished = isPlanFinished(plan);
  const todayKey = getDateKey();
  const todayNote = plan.notes?.[todayKey] || '';
  const noteDraft = noteDrafts[plan.id] ?? todayNote;

  function moveMonth(delta) {
    setViewMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  }

  function toggleReminder() {
    const nextEnabled = !plan.remindersEnabled;
    if (nextEnabled && notificationPermission !== 'granted') {
      onEnableNotifications().then(permission => {
        if (permission === 'granted') {
          onUpdatePlanReminder(plan.id, { remindersEnabled: true });
          onShowNotice('Reading reminder enabled.');
        }
      });
      return;
    }
    onUpdatePlanReminder(plan.id, { remindersEnabled: nextEnabled });
    onShowNotice(nextEnabled ? 'Reading reminder enabled.' : 'Reading reminder disabled.');
  }

  return (
    <div className='plans-detail'>
      <div className='plans-detail-header'>
        <div>
          <span className='plans-detail-book'>{getBookByValue(plan.bookValue).name}</span>
          <h3>{getPlanTitle(plan)}</h3>
          <p>
            {getPlanMeta(plan)} · Started {formatPlanDate(parseDateKey(plan.startDate))} ·{' '}
            {progress.daysLeft > 0 ? `${progress.daysLeft} days left` : 'Finished'}
          </p>
        </div>
        <div className='plans-detail-stats'>
          <div className='plans-detail-stat'>
            <strong>{progress.completed}</strong>
            <span>/ {progress.total} days</span>
          </div>
          <div className='plans-detail-stat'>
            <strong>{streak.current}</strong>
            <span>day streak</span>
          </div>
          <div className='plans-detail-stat'>
            <strong>{progress.percent}%</strong>
            <span>complete</span>
          </div>
        </div>
      </div>

      <div className='plans-detail-body'>
        <div className='plans-detail-main'>
          <div className='plans-today-card'>
            <div className='plans-today-card-head'>
              <div>
                <span className='plans-today-eyebrow'>Today's reading</span>
                {today ? (
                  <h4>{today.label}</h4>
                ) : (
                  <h4>{finished ? 'Plan complete' : 'No reading scheduled'}</h4>
                )}
              </div>
              {today ? (
                <button
                  type='button'
                  className={`plans-today-done-btn ${today.completed ? 'is-done' : ''}`}
                  onClick={() => {
                    onMarkPlanDay(plan.id, today.dateKey, !today.completed);
                    onShowNotice(today.completed ? 'Reading unmarked.' : 'Marked today as read.');
                  }}
                >
                  <Check className='ui-icon' aria-hidden='true' />
                  {today.completed ? 'Read' : 'Mark as read'}
                </button>
              ) : null}
            </div>
            {today ? (
              <div className='plans-today-actions'>
                <button type='button' className='plans-today-read-btn' onClick={() => onOpenPlanDay(plan, today.dateKey)}>
                  <BookOpen className='ui-icon' aria-hidden='true' />
                  Open in reader
                </button>
                <span className='plans-today-hint'>{formatPlanDate(new Date())}</span>
              </div>
            ) : null}
          </div>

          <div className='plans-calendar'>
            <div className='plans-calendar-head'>
              <span className='plans-calendar-title'>{getMonthLabel(viewMonth)}</span>
              <div className='plans-calendar-nav'>
                <button type='button' onClick={() => moveMonth(-1)} aria-label='Previous month'>
                  <ChevronLeft size={18} aria-hidden='true' />
                </button>
                <button
                  type='button'
                  onClick={() => setViewMonth(new Date())}
                  aria-label='Jump to current month'
                >
                  Today
                </button>
                <button type='button' onClick={() => moveMonth(1)} aria-label='Next month'>
                  <ChevronRight size={18} aria-hidden='true' />
                </button>
              </div>
            </div>
            <div className='plans-calendar-weekdays'>
              {getWeekdayLabels().map(label => (
                <span key={label}>{label}</span>
              ))}
            </div>
            <div className='plans-calendar-grid'>
              {calendar.cells.map((cell, index) => {
                if (!cell) {
                  return <div key={`empty-${index}`} className='plans-calendar-day is-empty' />;
                }
                const range = getChapterRangeForDay(plan, cell.dayIndex);
                const dayCompleted = Boolean(plan.completedDays?.[cell.dateKey]);
                return (
                  <button
                    key={cell.dateKey}
                    type='button'
                    className={`plans-calendar-day is-${cell.status} ${dayCompleted ? 'is-completed' : ''}`}
                    disabled={!range || cell.status === 'rest'}
                    onClick={() => onOpenPlanDay(plan, cell.dateKey)}
                    aria-label={`${getMonthLabel(cell.date)} ${cell.day}: ${range ? `${getBookByValue(plan.bookValue).name} ${range.start}-${range.end}` : 'Rest day'}`}
                  >
                    <span className='plans-calendar-day-num'>{cell.day}</span>
                    {range ? (
                      <span className='plans-calendar-day-ref'>
                        {range.start === range.end ? range.start : `${range.start}-${range.end}`}
                      </span>
                    ) : (
                      <span className='plans-calendar-day-rest'>Rest</span>
                    )}
                    {dayCompleted ? (
                      <Check className='plans-calendar-day-check' size={12} aria-hidden='true' />
                    ) : null}
                  </button>
                );
              })}
            </div>
            <div className='plans-calendar-legend'>
              <span><i className='legend-dot is-today' />Today</span>
              <span><i className='legend-dot is-done' />Done</span>
              <span><i className='legend-dot is-missed' />Missed</span>
              <span><i className='legend-dot is-upcoming' />Upcoming</span>
            </div>
          </div>

          <div className='plans-reminder'>
            <div className='plans-reminder-head'>
              <div className='plans-reminder-title'>
                {plan.remindersEnabled ? <Bell className='ui-icon' aria-hidden='true' /> : <BellOff className='ui-icon' aria-hidden='true' />}
                <div>
                  <strong>Daily reading reminder</strong>
                  <span>{plan.remindersEnabled ? `Every day at ${formatTime(plan.reminderTime)}` : 'No reminder set'}</span>
                </div>
              </div>
              <label className='plans-reminder-toggle'>
                <input
                  type='checkbox'
                  checked={plan.remindersEnabled}
                  onChange={toggleReminder}
                  aria-label='Enable daily reminder'
                />
                <span />
              </label>
            </div>
            {plan.remindersEnabled ? (
              <div className='plans-reminder-controls'>
                <label className='home-plan-field plans-reminder-time'>
                  <span>Reminder time</span>
                  <input
                    type='time'
                    value={plan.reminderTime || '08:00'}
                    onChange={event => onUpdatePlanReminder(plan.id, { reminderTime: event.target.value })}
                  />
                </label>
                <span className='plans-reminder-help'>
                  {notificationPermission === 'granted'
                    ? 'Shows an in-app notice and a system notification at the chosen time.'
                    : 'In-app notice only. Enable system notifications for OS-level reminders.'}
                </span>
              </div>
            ) : null}
          </div>
        </div>

        <aside className='plans-detail-side'>
          <div className='plans-note-card'>
            <div className='plans-note-head'>
              <NotebookPen className='ui-icon' aria-hidden='true' />
              <strong>Today's note</strong>
            </div>
            <label className='plans-note-field'>
              <span>Attach a note to today's reading</span>
              <textarea
                rows={5}
                value={noteDraft}
                spellCheck
                placeholder={`Reflections on ${today ? today.label : 'this passage'}...`}
                onChange={event => setNoteDrafts(prev => ({ ...prev, [plan.id]: event.target.value }))}
              />
            </label>
            <div className='plans-note-actions'>
              <button
                type='button'
                className='plans-note-save-btn'
                onClick={() => {
                  onSavePlanNote(plan.id, todayKey, noteDraft);
                  setNoteDrafts(prev => ({ ...prev, [plan.id]: noteDraft }));
                  onShowNotice(noteDraft.trim() ? 'Note saved to this plan.' : 'Note cleared from this plan.');
                }}
              >
                Save note
              </button>
            </div>
            {todayNote ? (
              <p className='plans-note-saved'>Saved: {todayNote}</p>
            ) : null}
          </div>

          <div className='plans-streak-card'>
            <div className='plans-note-head'>
              <Flame className='ui-icon' aria-hidden='true' />
              <strong>Streak</strong>
            </div>
            <div className='plans-streak-stats'>
              <div>
                <strong>{streak.current}</strong>
                <span>Current</span>
              </div>
              <div>
                <strong>{streak.best}</strong>
                <span>Best</span>
              </div>
              <div>
                <strong>{progress.completed}</strong>
                <span>Done</span>
              </div>
            </div>
            <p className='plans-streak-help'>
              Mark each day read to keep your streak alive. Missed days appear in the calendar.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
