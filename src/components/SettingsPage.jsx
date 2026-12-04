import React, { useRef } from 'react';
import { Bell, BookOpen, Database, Download, HardDrive, Palette, RefreshCw, Upload } from 'lucide-react';
import { sortVersionsForMenu, isVersionAvailable, getBookName } from '../data/catalog.js';

function SettingRow({ label, description, children, className = '' }) {
  return (
    <div className={`settings-row ${className}`.trim()}>
      <div className='settings-row-copy'>
        <strong>{label}</strong>
        {description ? <span>{description}</span> : null}
      </div>
      <div className='settings-row-control'>{children}</div>
    </div>
  );
}

function SettingsSection({ icon: Icon, title, description, children }) {
  return (
    <section className='settings-section-card'>
      <div className='settings-section-header'>
        <span className='settings-section-icon'>
          <Icon size={20} aria-hidden='true' />
        </span>
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </div>
      <div className='settings-section-body'>{children}</div>
    </section>
  );
}

export default function SettingsPage({
  themeMode,
  onThemeMode,
  fontSize,
  onFontSize,
  fontFamily,
  onFontFamily,
  fontChoices,
  readerTheme,
  readerThemes,
  onReaderTheme,
  activeVersion,
  versions,
  onVersion,
  memoryStatus,
  profileUser,
  profileBusy,
  onSync,
  syncing = false,
  signedIn = false,
  notificationPermission = 'default',
  onEnableNotifications,
  activeLocation,
  onOpenReader,
  onExportMemory,
  onImportMemory,
  onSaveCloudMemory,
  onLoadCloudMemory,
  onDesktopDownload,
}) {
  const importInputRef = useRef(null);
  const notificationLabel =
    notificationPermission === 'granted'
      ? 'Enabled'
      : notificationPermission === 'denied'
        ? 'Blocked in browser'
        : notificationPermission === 'unsupported'
          ? 'Not supported here'
          : 'Not enabled';

  return (
    <section className='settings-page'>
      <header className='page-header-row settings-page-header'>
        <div>
          <div className='page-eyebrow'>Settings</div>
          <h1>App settings</h1>
          <p>Only browser-safe settings needed by the web reader are shown here. Changes are saved automatically in this browser and merged with your account when you sign in.</p>
        </div>
        <div className='settings-header-actions'>
          <span className={`settings-account-state ${signedIn ? 'is-online' : ''}`}>
            {signedIn ? 'Account sync on' : 'Local browser only'}
          </span>
          <button
            type='button'
            className='settings-sync-btn'
            onClick={onSync}
            disabled={!signedIn || syncing}
            title={signedIn ? 'Sync saved items with your account' : 'Sign in to sync saved items'}
          >
            <RefreshCw size={15} className={syncing ? 'is-spinning' : ''} aria-hidden='true' />
            {syncing ? 'Syncing…' : 'Sync now'}
          </button>
        </div>
      </header>

      <div className='settings-section-grid'>
        <SettingsSection icon={Palette} title='Appearance' description='Theme and reading display preferences.'>
          <SettingRow label='Theme'>
            <select value={themeMode} onChange={event => onThemeMode(event.target.value)}>
              <option value='light'>Light</option>
              <option value='dark'>Dark</option>
            </select>
          </SettingRow>
          <SettingRow label='Reading theme' description='Colour of the scripture reading card.'>
            <select value={readerTheme} onChange={event => onReaderTheme(event.target.value)}>
              {readerThemes.map(theme => (
                <option key={theme.id} value={theme.id}>{theme.name}</option>
              ))}
            </select>
          </SettingRow>
          <SettingRow label='Reader font size' description='Drag to change the scripture text size.'>
            <div className='settings-range-row'>
              <input type='range' min='15' max='30' value={fontSize} onChange={event => onFontSize(parseInt(event.target.value, 10))} />
              <span className='settings-value-pill'>{fontSize}px</span>
            </div>
          </SettingRow>
          <SettingRow label='Reader font family'>
            <select value={fontFamily} onChange={event => onFontFamily(event.target.value)}>
              {fontChoices.map(choice => (
                <option key={choice.id} value={choice.family}>
                  {choice.label}
                </option>
              ))}
            </select>
          </SettingRow>
        </SettingsSection>

        <SettingsSection icon={BookOpen} title='Bible reader' description='Default reader options for the web app.'>
          <SettingRow label='Current translation'>
            <select value={activeVersion.value} onChange={event => onVersion(event.target.value)}>
              {sortVersionsForMenu(versions).map(version => (
                <option key={version.value} value={version.value} disabled={!isVersionAvailable(version)}>
                  {isVersionAvailable(version) ? version.label : `${version.label} (not installed)`}
                </option>
              ))}
            </select>
          </SettingRow>
          <SettingRow label='Last-read state' description={`Saved locally in this browser · ${getBookName(activeLocation?.bookValue)} ${activeLocation?.chapter}`}>
            <button type='button' className='settings-static-pill settings-action-pill' onClick={onOpenReader}>
              Resume reading
            </button>
          </SettingRow>
        </SettingsSection>

        <SettingsSection icon={Bell} title='Notifications' description='Native reminder support can be wired after browser permission handling.'>
          <SettingRow label='Daily verse reminder' description={`Browser permission: ${notificationLabel}`}>
            <button
              type='button'
              className='settings-static-pill settings-action-pill'
              onClick={onEnableNotifications}
              disabled={notificationPermission === 'granted' || notificationPermission === 'unsupported'}
            >
              {notificationPermission === 'granted'
                ? 'Enabled'
                : notificationPermission === 'denied'
                  ? 'Blocked — check browser settings'
                  : notificationPermission === 'unsupported'
                    ? 'Not supported'
                    : 'Enable reminders'}
            </button>
          </SettingRow>
        </SettingsSection>

        <SettingsSection icon={Database} title='Storage' description='Bible text stays static; personal state stays small.'>
          <SettingRow label='Anonymous reading'>
            <span className='settings-static-pill'>Available</span>
          </SettingRow>
          <SettingRow label='Browser memory' description='Bookmarks, highlights, notes, loved chapters, tabs, and reader preferences are saved locally.'>
            <span className='settings-static-pill'>{memoryStatus?.enabled ? 'Autosave on' : 'Unavailable'}</span>
          </SettingRow>
          <SettingRow label='Saved items' description={`${memoryStatus?.tabCount || 0} reader tab${memoryStatus?.tabCount === 1 ? '' : 's'} saved.`}>
            <span className='settings-static-pill'>{memoryStatus?.savedItemCount || 0} items</span>
          </SettingRow>
          <SettingRow label='Memory size' description={memoryStatus?.storageKey || 'Local browser storage'}>
            <span className='settings-static-pill'>{Math.max(1, Math.ceil((memoryStatus?.estimatedBytes || 0) / 1024))} KB</span>
          </SettingRow>
        </SettingsSection>

        <SettingsSection icon={HardDrive} title='Memory sync' description='Export or import a ReadBible memory file for backup or Electron sync.'>
          <SettingRow label='Sync format' description='Use this file to move notes, highlights, bookmarks, loved chapters, tabs, and reading settings.'>
            <span className='settings-static-pill'>{memoryStatus?.syncFormat || 'ReadBible memory'}</span>
          </SettingRow>
          <SettingRow label='Account sync' description='Highlights, notes and bookmarks refresh automatically every 30 seconds and when this tab regains focus.'>
            <button type='button' className='settings-sync-btn settings-sync-btn--small' onClick={onSync} disabled={!signedIn || syncing}>
              <RefreshCw size={14} className={syncing ? 'is-spinning' : ''} aria-hidden='true' />
              {syncing ? 'Syncing…' : 'Sync now'}
            </button>
          </SettingRow>
          <div className='settings-memory-actions'>
            <button type='button' className='settings-memory-btn' onClick={onSaveCloudMemory} disabled={!profileUser || profileBusy}>
              <Upload size={16} aria-hidden='true' />
              <span>Save cloud sync</span>
            </button>
            <button type='button' className='settings-memory-btn' onClick={onLoadCloudMemory} disabled={!profileUser || profileBusy}>
              <Download size={16} aria-hidden='true' />
              <span>Load cloud sync</span>
            </button>
            <button type='button' className='settings-memory-btn' onClick={onExportMemory}>
              <Download size={16} aria-hidden='true' />
              <span>Export memory</span>
            </button>
            <button type='button' className='settings-memory-btn' onClick={() => importInputRef.current?.click()}>
              <Upload size={16} aria-hidden='true' />
              <span>Import memory</span>
            </button>
            <input
              ref={importInputRef}
              className='settings-memory-file'
              type='file'
              accept='application/json,.json'
              onChange={event => {
                onImportMemory(event.target.files?.[0] || null);
                event.target.value = '';
              }}
            />
          </div>
          <SettingRow className='settings-row--wide' label='Desktop app' description='Use the newest Electron app release, then connect it to the same Worker API for account sync.'>
            <div className='settings-memory-actions'>
              <button type='button' className='settings-memory-btn' onClick={() => onDesktopDownload('windows')}>
                <Download size={16} aria-hidden='true' />
                <span>Windows</span>
              </button>
              <button type='button' className='settings-memory-btn' onClick={() => onDesktopDownload('mac')}>
                <Download size={16} aria-hidden='true' />
                <span>Mac</span>
              </button>
            </div>
          </SettingRow>
        </SettingsSection>
      </div>
    </section>
  );
}
