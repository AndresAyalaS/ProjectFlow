import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="stat-card">
      <div class="flex items-center justify-between">
        <div>
          <p class="stat-label">{{ label }}</p>
          <p class="stat-value">{{ value }}</p>
        </div>
        <div 
          class="w-12 h-12 rounded-lg flex items-center justify-center"
          [ngClass]="iconBgClass"
        >
          <ng-content select="[icon]"></ng-content>
        </div>
      </div>
      @if (trend) {
        <div class="mt-4 flex items-center text-sm">
          <span [ngClass]="trend > 0 ? 'stat-trend-up' : 'stat-trend-down'">
            {{ trend > 0 ? '+' : '' }}{{ trend }}%
          </span>
          <span class="text-gray-500 ml-2">vs last week</span>
        </div>
      }
    </div>
  `,
})
export class StatCardComponent {
  @Input() label = '';
  @Input() value: string | number = 0;
  @Input() trend?: number;
  @Input() iconBgClass = 'bg-blue-100 text-blue-600';
}
