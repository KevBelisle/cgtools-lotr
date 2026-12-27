import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { CardSearch } from "@/components/pages/card-search";
import { PAGE_SIZE, useLoadMore } from "@/components/search/use-load-more";
import { cleanSearchText, cleanSearchTitle } from "@/lotr/clean-search-text";
import { cardBaseQuery, CardBaseQueryResult } from "@/lotr/database-schema";
import { Card, lotrCardFromCardBaseQuery } from "@/lotr/lotr-schema";
import execCompiledQuery from "@/sqljs/exec-compiled-query";
import { SqljsDbContext } from "@/sqljs/sqljs-provider";
import { sql } from "kysely";
import { useCallback, useContext, useState } from "react";
import type { Database } from "sql.js";

type TitleSearch = {
  query: string;
};

// Loads the full details of the given cards, in the same order
function loadCards(ids: string[], db: Database): Card[] {
  const compiledQuery = cardBaseQuery.where("c.Slug", "in", ids).compile();
  const queryResults = execCompiledQuery(compiledQuery, db);

  const cardsById = new Map(
    (queryResults as CardBaseQueryResult[])
      .map(lotrCardFromCardBaseQuery)
      .map((card) => [card.Slug, card]),
  );

  return ids.map((id) => cardsById.get(id)!);
}

export const Route = createFileRoute("/cards/search/")({
  component: CardSearchRouteComponent,

  validateSearch: (search: Record<string, unknown>): TitleSearch => {
    return {
      query: search.query as string,
    };
  },
  loaderDeps: ({ search: { query } }) => ({ query }),
  staleTime: 0,
  preloadStaleTime: 0,

  loader: async ({ context, deps: { query: titleSearch } }) => {
    const searchFilters = context.searchFilterContext[0];
    const sortOrder = context.sortOrderContext[0];
    const rcoOnly = context.rcoOnlyFilterContext[0];

    let filteredQuery = cardBaseQuery;

    if (rcoOnly.checked) {
      // If RCO only filter is enabled, we filter the query to only include RCO cards
      filteredQuery = filteredQuery.where("c.IsRCO", "=", true);
    }

    for (const filter of Object.values(searchFilters)) {
      const frontColumn = `f.${filter.id}` as keyof Omit<
        CardBaseQueryResult,
        "ProductCards" | "IsRCO"
      >;
      const backColumn = `b.${filter.id}` as keyof Omit<
        CardBaseQueryResult,
        "ProductCards" | "IsRCO"
      >;

      switch (filter.type) {
        case "input":
          if (filter.value) {
            filteredQuery = filteredQuery.where((eb) =>
              eb.or([
                eb(frontColumn, "like", `%${cleanSearchText(filter.value!)}%`),
                eb(backColumn, "like", `%${cleanSearchText(filter.value!)}%`),
              ]),
            );
          }
          break;

        case "multiselect":
          if (filter.value) {
            filteredQuery = filteredQuery.where((eb) => {
              return eb.or(
                filter.value!.flatMap((v) => [
                  eb(frontColumn, "=", v),
                  eb(backColumn, "=", v),
                ]),
              );
            });
          }
          break;

        case "range":
          if (filter.value) {
            filteredQuery = filteredQuery.where((eb) => {
              let criteria = [];

              criteria.push(
                eb.and([
                  eb(frontColumn, ">=", filter.value!.range[0]),
                  eb(frontColumn, "<=", filter.value!.range[1]),
                ]),
              );
              criteria.push(
                eb.and([
                  eb(backColumn, ">=", filter.value!.range[0]),
                  eb(backColumn, "<=", filter.value!.range[1]),
                ]),
              );

              if (filter.value!.special) {
                criteria.push(
                  eb.or(
                    filter.value!.special.flatMap((s) => [
                      eb(frontColumn, "=", s),
                      eb(backColumn, "=", s),
                    ]),
                  ),
                );
              }

              return eb.or(criteria);
            });
          }
          break;
      }
    }

    if (titleSearch) {
      filteredQuery = filteredQuery.where((eb) =>
        eb.or([
          eb("f.Search_Title", "like", `%${cleanSearchTitle(titleSearch)}%`),
          eb("b.Search_Title", "like", `%${cleanSearchTitle(titleSearch)}%`),
        ]),
      );
    }

    if (sortOrder === "Random") {
      filteredQuery = filteredQuery.orderBy(sql`random()`);
    } else {
      const sortColumn = `f.${String(sortOrder)}` as keyof CardBaseQueryResult;
      filteredQuery = filteredQuery.orderBy(sortColumn, (ob) =>
        ob.asc().nullsLast(),
      );
    }

    // Only fetch the ids of all the matches: card details are loaded one page
    // at a time, which keeps searches fast on large databases
    const compiledQuery = filteredQuery
      .clearSelect()
      .select("c.Slug as id")
      .compile();

    const db = context.sqljsDbContext.sqljsDb!;
    const cardIds = execCompiledQuery(compiledQuery, db).map(({ id }) => id);

    return {
      cardIds,
      firstPage: loadCards(cardIds.slice(0, PAGE_SIZE), db),
    };
  },
});

function debounce(fn: Function, ms = 300) {
  let timeoutId: ReturnType<typeof setTimeout>;
  return function (this: any, ...args: any[]) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn.apply(this, args), ms);
  };
}

function CardSearchRouteComponent() {
  const { query: urlQuery } = Route.useSearch();
  const [query, setQuery] = useState(urlQuery);
  const { cardIds, firstPage } = Route.useLoaderData();
  const { sqljsDb } = useContext(SqljsDbContext);
  const { items: cards, loadMore } = useLoadMore(
    cardIds,
    firstPage,
    useCallback((ids: string[]) => loadCards(ids, sqljsDb!), [sqljsDb]),
  );
  const navigate = useNavigate({ from: Route.fullPath });

  const debouncedNavigate = debounce(navigate, 300);

  // Immediately setQuery in local state
  // and then navigate after a delay to avoid too many navigations and DB queries
  const rawSetQuery = (query: string) => {
    setQuery(query);
    debouncedNavigate({
      search: (prev: any) => {
        return { ...prev, query: query };
      },
      replace: true,
    });
  };

  return (
    <>
      <CardSearch
        query={query}
        setQuery={rawSetQuery}
        cards={cards}
        totalCards={cardIds.length}
        onLoadMore={loadMore}
      />
    </>
  );
}
