import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router'; 
import { HeaderComponent } from '../header/header.component';
import { SidebarComponent } from '../sidebar/sidebar.component';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, HeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl:'./main-layout.component.html',
  styleUrl:'./main-layout.component.css',
})
export class MainLayoutComponent {
  private readonly router = inject(Router);

  handleQuickAsk(prompt: string): void {
    void this.router.navigate(['/ai-assistant'], { queryParams: { q: prompt } });
  }
}