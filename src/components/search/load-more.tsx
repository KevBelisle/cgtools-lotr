import { PAGE_SIZE } from "@/components/search/use-load-more";
import { Box, Button, Text } from "@chakra-ui/react";

export function LoadMore({
  shown,
  total,
  onLoadMore,
}: {
  shown: number;
  total: number;
  onLoadMore: () => void;
}) {
  const nextCount = Math.min(PAGE_SIZE, total - shown);

  return (
    <Box mt={16} textAlign="center">
      {nextCount > 0 ? (
        <Button
          size="xs"
          variant="surface"
          w="xs"
          maxW="80vw"
          onClick={onLoadMore}
        >
          Show {nextCount} more
          <Text as="span" color="night.300" fontWeight="normal">
            ({shown} of {total})
          </Text>
        </Button>
      ) : (
        <Text fontSize="sm" color="night.300">
          {total || "No"} {total === 1 ? "card" : "cards"} found
        </Text>
      )}
    </Box>
  );
}
