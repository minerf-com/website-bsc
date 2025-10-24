// Load Phaser from CDN if not already available
(function() {
  if (typeof window !== 'undefined' && !window.Phaser) {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/phaser@3.60.0/dist/phaser.min.js';
    script.async = true;
    script.onload = function() {
      console.log('Phaser loaded from CDN');
    };
    script.onerror = function() {
      console.error('Failed to load Phaser from CDN');
    };
    document.head.appendChild(script);
  }
})(); 