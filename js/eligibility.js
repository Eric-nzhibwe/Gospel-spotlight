// Gospel Spotlight 2027 – Eligibility Page Script
import { initNavScroll, initNavDrawer, initSmoothScroll, initFadeIn } from './nav.js';

initNavScroll();
initNavDrawer();
initSmoothScroll();
initFadeIn('.entry-type-card, .req-card, .rules-notice-card');

// Pre-select entry type from URL param — passes choice to signup.js via sessionStorage
const params    = new URLSearchParams(window.location.search);
const entryType = params.get('type');
if (entryType) {
  sessionStorage.setItem('gs_entry_type', entryType);
}
