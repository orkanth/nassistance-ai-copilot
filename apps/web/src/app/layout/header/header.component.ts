import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl:'./header.component.html',
  styleUrl:'./header.component.css'
})
export class HeaderComponent {
  query = '';
  readonly quickAsk = output<string>();

  onSubmit(): void {
    const trimmed = this.query.trim();
    if (!trimmed) return;
    this.quickAsk.emit(trimmed);
    this.query = '';
  }
}