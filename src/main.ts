// Main entry point for BIRME TypeScript application

import { BFile } from './classes/BFile';
import { BConfig } from './classes/BConfig';
import { Birme } from './classes/Birme';
import { Hermite_class as HermiteClass } from './utils/hermite';

// Import external library type definitions
import './types/external';

// Make classes available globally for backward compatibility with existing HTML event handlers


// Initialize global instances
window.birme = new Birme();
window.config = new BConfig();

// Make constructors available globally for any potential external use
window.BFile = BFile;
window.BConfig = BConfig;
window.Birme = Birme;
window.Hermite_class = HermiteClass;

// Theme toggle functionality
function toggleTheme(): void {
  const html = document.documentElement;
  const isDarkMode = html.classList.contains('dark-mode');
  
  if (isDarkMode) {
    html.classList.remove('dark-mode');
    localStorage.setItem('theme', 'light');
  } else {
    html.classList.add('dark-mode');
    localStorage.setItem('theme', 'dark');
  }
}

// Initialize theme on page load
function initTheme(): void {
  const savedTheme = localStorage.getItem('theme');
  const html = document.documentElement;
  
  // Default to dark mode if no saved preference
  if (savedTheme === 'light') {
    html.classList.remove('dark-mode');
  } else {
    html.classList.add('dark-mode');
  }
}

// Make toggleTheme available globally for HTML onclick handler
window.toggleTheme = toggleTheme;

// Initialize theme when DOM is ready
document.addEventListener('DOMContentLoaded', initTheme);

// Testing code (same as original)
if (document.location.href.indexOf("8080") > -1) {
  // Note: Test image functionality would need to be implemented
  // as the original references files that may not exist
  console.log("Development mode detected");
}

console.log("BIRME TypeScript version initialized");