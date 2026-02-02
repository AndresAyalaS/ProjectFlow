import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <div class="min-h-screen bg-gray-50 flex">
      <!-- Sidebar -->
      <aside class="w-64 bg-white border-r border-gray-200 fixed h-full">
        <!-- Logo -->
        <div class="h-16 flex items-center px-6 border-b border-gray-200">
          <h1 class="text-xl font-bold text-primary-600">
            <span class="text-gray-900">ProjectFlow</span> Pro
          </h1>
        </div>

        <!-- Navigation -->
        <nav class="p-4 space-y-2">
          <a
            routerLink="/dashboard"
            routerLinkActive="nav-link-active"
            class="nav-link"
          >
            <svg class="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>
            </svg>
            Dashboard
          </a>

          <a
            routerLink="/projects"
            routerLinkActive="nav-link-active"
            class="nav-link"
          >
            <svg class="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/>
            </svg>
            Proyectos
          </a>
        </nav>

        <!-- Connection Status -->
        <div class="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200">
          <div class="flex items-center text-sm text-gray-500">
            <span 
              class="w-2 h-2 rounded-full mr-2"
              [class.bg-green-500]="true"
              [class.bg-red-500]="false"
            ></span>
            Sincronización activa
          </div>
        </div>
      </aside>

      <!-- Main Content -->
      <main class="flex-1 ml-64">
        <!-- Header -->
        <header class="h-16 bg-white border-b border-gray-200 flex items-center px-8 sticky top-0 z-10">
          <div class="flex-1"></div>
          
          <!-- User Avatar (placeholder) -->
          <div class="flex items-center space-x-4">
            <button class="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg">
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
              </svg>
            </button>
            <div class="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center text-white font-medium">
              U
            </div>
          </div>
        </header>

        <!-- Page Content -->
        <div class="p-8">
          <ng-content></ng-content>
        </div>
      </main>
    </div>
  `,
})
export class LayoutComponent {}
