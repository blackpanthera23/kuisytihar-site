// Shared HTML helpers for the audit library (task 6.1).
//
// These functions are pure: they parse built HTML and read text out of it,
// with no file I/O. The audits that follow (copy, content, structure, meta,
// booking, nav, verification, portfolio) import them.
//
// Visible text. The design ("Audit library and scripts") and tasks.md 6.1
// define visible text as the text a reader sees, taken from outside <script>,
// <style> and <template>, plus the alt text of images. We make two choices
// the design leaves open and state them here:
//
//   1. <noscript> content is INCLUDED. The design lists only script, style and
//      template as exclusions, and noscript content is shown to visitors
//      without JavaScript, who the site must still serve (Requirement 6.10).
//      Including it makes the copy audit stricter, never weaker.
//   2. CSS-based hiding (display:none, the hidden attribute, aria-hidden) is
//      NOT resolved. These helpers do not render CSS, so they cannot know what
//      a stylesheet hides. They extract the document's text as authored.
//
// HTML comments are skipped. Whitespace (including non-breaking spaces and
// other Unicode spaces, which JavaScript's \s matches) is collapsed to single
// spaces and trimmed. Text nodes are concatenated in document order the way
// Element.textContent does, so inline runs are not split; alt text is padded
// with spaces so it never fuses with its neighbours.

import { parseHTML } from 'linkedom';

const NODE_TEXT = 3;
const NODE_ELEMENT = 1;

// Element content that is never visible text.
const SKIP_CONTENT = new Set(['script', 'style', 'template']);

// Parses an HTML string into a linkedom document. Accepts anything string-like;
// an empty string yields a document with a null documentElement, which the
// readers below handle.
export function parseDocument(html) {
  const { document } = parseHTML(String(html ?? ''));
  return document;
}

// Returns the node to read text from. For a document, that is <body> (so the
// <head> title and meta are not counted as visible text). For an element or a
// fragment, it is the node itself.
function resolveRoot(root) {
  if (!root) return null;
  if ('documentElement' in root) {
    let body = null;
    try {
      body = root.body;
    } catch {
      body = null;
    }
    if (!body) body = root.querySelector ? root.querySelector('body') : null;
    return body ?? root.documentElement ?? root;
  }
  return root;
}

function collectText(node, out) {
  for (const child of node.childNodes) {
    if (child.nodeType === NODE_TEXT) {
      out.push(child.data ?? child.nodeValue ?? '');
    } else if (child.nodeType === NODE_ELEMENT) {
      const tag = (child.localName ?? '').toLowerCase();
      if (SKIP_CONTENT.has(tag)) continue;
      if (child.hasAttribute && child.hasAttribute('alt')) {
        out.push(` ${child.getAttribute('alt') ?? ''} `);
      }
      collectText(child, out);
    }
    // Comments (nodeType 8) and anything else are skipped.
  }
}

// Collapses every run of whitespace to a single space and trims the ends.
export function normalizeWhitespace(text) {
  return String(text).replace(/\s+/g, ' ').trim();
}

// The visible text of a document, element or fragment, normalized. For a
// document, this is the body text plus image alt text, excluding script, style
// and template content and HTML comments (see the module comment).
export function visibleText(root) {
  const node = resolveRoot(root);
  if (!node) return '';
  const out = [];
  collectText(node, out);
  return normalizeWhitespace(out.join(''));
}

// Convenience: parse an HTML string and return its visible text.
export function visibleTextFromHtml(html) {
  return visibleText(parseDocument(html));
}
