import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NavItem } from '../../shared/models/banking.models';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarComponent {
  readonly navItems = signal<NavItem[]>([
    { label: 'Dashboard', route: '/dashboard', icon: '🏠' },
    { label: 'AI Assistant', route: '/ai-assistant', icon: '🤖' },
    { label: 'Transactions', route: '/transactions', icon: '💳' },
    { label: 'Accounts', route: '/accounts', icon: '🏦' },
    { label: 'Knowledge Center', route: '/knowledge-center', icon: '📚' },
    // { label: 'Reports & Insights', route: '/reports', icon: '📊' },
    { label: 'Settings', route: '/settings', icon: '⚙️' },
  ]);
}