// Entry for every page except the blog and the frozen pages: style Satah Ukur.
// The menu, the anchors and the board loader are in src/site.js, shared with
// the blog entry (src/main.js).
import './ukur.css';
import './site.js';
import { enhanceMeja } from './meja.js';

// A module script runs after the page is parsed, so the figure is there.
enhanceMeja();
