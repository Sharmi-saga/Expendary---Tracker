import { useEffect } from 'react';

/** Paints the whole document navy while an auth page is shown, so no white strip appears on scroll or overscroll. */
export function useDarkPage(color = '#0A1830') {
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtml = html.style.backgroundColor;
    const prevBody = body.style.backgroundColor;
    html.style.backgroundColor = color;
    body.style.backgroundColor = color;
    return () => {
      html.style.backgroundColor = prevHtml;
      body.style.backgroundColor = prevBody;
    };
  }, [color]);
}
