import { useEffect } from 'react';

const SITE = 'Sorrel';

/** Sets the tab title: "Knitwear — Sorrel". Leave the title out for the home page's plain "Sorrel". */
export const usePageTitle = (title?: string | null) => {
  useEffect(() => {
    document.title = title ? `${title} — ${SITE}` : SITE;
  }, [title]);
};
