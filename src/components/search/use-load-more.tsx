import { useCallback, useState } from "react";

export const PAGE_SIZE = 30;

/**
 * Shows the results of a search one page at a time.
 *
 * `ids` lists every match, in display order, and `firstPage` holds the first
 * `PAGE_SIZE` items. Later pages are only loaded when asked for. A new `ids`
 * array (search, filter or sort change) starts again from the first page.
 */
export function useLoadMore<T>(
  ids: string[],
  firstPage: T[],
  loadItems: (ids: string[]) => T[],
) {
  const [loaded, setLoaded] = useState({ ids, items: firstPage });
  const items = loaded.ids === ids ? loaded.items : firstPage;

  const loadMore = useCallback(() => {
    const nextIds = ids.slice(items.length, items.length + PAGE_SIZE);
    setLoaded({ ids, items: [...items, ...loadItems(nextIds)] });
  }, [ids, items, loadItems]);

  return { items, loadMore };
}
