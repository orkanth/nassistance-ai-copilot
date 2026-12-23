import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, PLATFORM_ID, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

type SettingsTab = 'profile' | 'security' | 'preferences' | 'about';
type ThemeMode = 'light' | 'dark' | 'system';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsComponent {
  private readonly platformId = inject(PLATFORM_ID);

  readonly activeTab = signal<SettingsTab>('profile');
  readonly savedNotice = signal<string | null>(null);

  // Profile (synthetic demo user)
  readonly displayName = signal('Ravikanth K');
  readonly email = signal('ravikanth@example.com');
  readonly role = signal('Banking Customer (Sandbox Demo)');
  readonly memberSince = signal('21 Dec 2026');

  // Preferences
  readonly theme = signal<ThemeMode>('light');
  readonly currency = signal('ZAR (R)');
  readonly emailNotifications = signal(true);
  readonly aiToolBadges = signal(true);

  // Security (ready for Entra ID on Day 5)
  readonly authProvider = signal('Microsoft Entra ID (Pending Day 5)');
  readonly piiMaskingEnabled = signal(true);

  readonly tabs: { id: SettingsTab; label: string }[] = [
    { id: 'profile', label: 'Profile' },
    { id: 'security', label: 'Security' },
    { id: 'preferences', label: 'Preferences' },
    { id: 'about', label: 'About' },
  ];

  setTab(tab: SettingsTab): void {
    this.activeTab.set(tab);
    this.savedNotice.set(null);
  }

  applyTheme(mode: ThemeMode): void {
    this.theme.set(mode);
    if (!isPlatformBrowser(this.platformId)) return;

    const root = document.documentElement;
    if (mode === 'system') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', mode);
    }
  }

  savePreferences(): void {
    this.savedNotice.set('Settings updated locally for this demo session.');
    setTimeout(() => this.savedNotice.set(null), 3000);
  }
}