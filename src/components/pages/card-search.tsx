import ControlledInput from "@/components/ui/controlled-input";
import type { Card as GameCard } from "@/lotr/lotr-schema";
import { RCOFilter } from "@/lotr/rco-filter";
import { RCOOnlyFilterContext } from "@/lotr/rco-filter-provider";
import {
  Badge,
  Container,
  Group,
  IconButton,
  Popover,
  Portal,
  SimpleGrid,
} from "@chakra-ui/react";
import { ReactNode, useRouter } from "@tanstack/react-router";
import { memo, useCallback, useContext } from "react";
import { LuFilter } from "react-icons/lu";
import { DisplaySelect } from "../search/display-select";
import { LoadMore } from "../search/load-more";
import { SearchFilters } from "../search/search";
import { OrderSelect } from "../search/sort-select";
import { SearchFilterContext } from "../ui/advanced-filters-provider";
import { DisplayContext } from "../ui/display-provider";

function CardResults({ cards }: { cards: GameCard[] }): ReactNode[] {
  const [displayOption] = useContext(DisplayContext);
  const DisplayComponent = displayOption.component;

  return cards.map((card) => {
    return (
      <DisplayComponent
        key={card.Slug}
        card={card}
        maxWidth="calc(100vw - 2 * var(--chakra-spacing-4))"
      />
    );
  });
}

const MemoizedCardResults = memo(CardResults, (prevProps, nextProps) => {
  // Only re-render if the cards array has changed
  return (
    prevProps.cards.length == nextProps.cards.length &&
    prevProps.cards.every(
      (card, index) => card.Slug === nextProps.cards[index]?.Slug,
    )
  );
});

export const CardSearch = ({
  query,
  setQuery,
  cards,
  totalCards,
  onLoadMore,
}: {
  query: string;
  setQuery: (query: string) => void;
  cards: GameCard[];
  totalCards: number;
  onLoadMore: () => void;
}) => {
  const [displayOption] = useContext(DisplayContext);
  const [RCOOnlyFilter] = useContext(RCOOnlyFilterContext);
  //const [sortOrder] = useContext(SortOrderContext);
  //const router = useRouter();

  const onChange = useCallback((e: any) => setQuery(e.target.value), []);
  const router = useRouter();

  const [searchFilters, setSearchFiltersRaw] = useContext(SearchFilterContext);
  const setSearchFilters: typeof setSearchFiltersRaw = useCallback(
    (value) => {
      setSearchFiltersRaw(value);
      router.invalidate();
    },
    [setSearchFiltersRaw, router],
  );
  const activeFiltersCount = searchFilters.filter(
    (filter) => filter.value !== undefined,
  ).length;

  return (
    <>
      <Container my={16} display="flex" flexDirection="column">
        <ControlledInput
          placeholder="Find by title..."
          value={query}
          onChange={onChange}
          size="lg"
          borderColor="sand.500"
          borderWidth={2}
          background="sand.50"
          variant="subtle"
          color="night.900"
          alignSelf="stretch"
          borderRadius={6}
          borderBottomRightRadius={0}
        />
        <Group
          attached
          width="fit-content"
          alignSelf="flex-end"
          borderColor="sand.500"
          borderWidth={2}
          borderTopWidth={0}
          background="night.800"
          borderBottomRadius={6}
          color="sand.200"
        >
          <RCOFilter
            borderRightWidth="2px"
            borderRightStyle="solid"
            borderRightColor="sand.500"
            marginEnd="0!" // Keep the filter button from overlapping the border
            alignSelf="stretch"
            borderBottomLeftRadius={4}
            backgroundColor={RCOOnlyFilter.checked ? "teal.800" : "night.800"}
            color={RCOOnlyFilter.checked ? "white" : "sand.200"}
          />

          <Popover.Root positioning={{ placement: "bottom-end" }}>
            <Popover.Trigger asChild>
              <IconButton
                size="lg"
                variant="subtle"
                background="transparent"
                borderRadius={0}
                _hover={{ background: "night.700" }}
                _expanded={{ background: "night.700" }}
              >
                {activeFiltersCount == 0 ? (
                  <LuFilter />
                ) : (
                  <>
                    <LuFilter />
                    <Badge
                      size="xs"
                      position={"absolute"}
                      top={5}
                      left={6}
                      variant="solid"
                    >
                      {activeFiltersCount}
                    </Badge>
                  </>
                )}
              </IconButton>
            </Popover.Trigger>
            <Portal>
              <Popover.Positioner>
                <Popover.Content
                  maxHeight="70vh"
                  overflowY="auto"
                  width="sm"
                >
                  <Popover.Body>
                    <SearchFilters
                      searchFilters={searchFilters}
                      setSearchFilters={setSearchFilters}
                    />
                  </Popover.Body>
                </Popover.Content>
              </Popover.Positioner>
            </Portal>
          </Popover.Root>
          <OrderSelect
            background="transparent"
            borderRadius={0}
            _hover={{ background: "night.700" }}
            _expanded={{ background: "night.700" }}
          />
          <DisplaySelect
            background="transparent"
            borderRadius={0}
            borderBottomRightRadius={4} // Follow the rounded corner of the bar
            _hover={{ background: "night.700" }}
            _expanded={{ background: "night.700" }}
          />
        </Group>
      </Container>
      <Container my={16}>
        <SimpleGrid gap="6" minChildWidth={displayOption.minWidth ?? "450px"}>
          <MemoizedCardResults cards={cards} />
        </SimpleGrid>
        <LoadMore
          shown={cards.length}
          total={totalCards}
          onLoadMore={onLoadMore}
        />
      </Container>
    </>
  );
};
