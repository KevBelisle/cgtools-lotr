import { config } from "@/lotr/config";
import sphereData from "@/lotr/display/sphere-data";
import { expansionIcons } from "@/lotr/expansion-icons";
import type { Card, Product } from "@/lotr/lotr-schema";
import { Box } from "@chakra-ui/react";

function ProductIcon({ product, size }: { product: Product; size: string }) {
  const Icon = product.ExpansionSymbol
    ? expansionIcons[product.ExpansionSymbol]
    : null;

  return Icon ? (
    <Icon className="product-icon" width={size} height={size} />
  ) : null;
}

function ChecklistRow({ product, card }: { product: Product; card: Card }) {
  const { Number, BackNumber, Quantity } = card.ProductCards[0];
  const { SphereIcon } = sphereData(card.Front.Sphere);

  // Both sides share a row: it's a single card to tick
  const number =
    BackNumber && BackNumber !== Number ? `${Number}/${BackNumber}` : Number;
  const title =
    BackNumber && card.Back?.Title && card.Back.Title !== card.Front.Title
      ? `${card.Front.Title} / ${card.Back.Title}`
      : card.Front.Title;

  return (
    <li>
      <span className="box" />
      <ProductIcon product={product} size="8pt" />
      <span className="number">{number}</span>
      <span className="quantity">{Quantity}x</span>
      <span className="title">{title}</span>
      <span className="type">
        {card.Front.Type}
        {card.Front.Subtype ? ` - ${card.Front.Subtype}` : null}
        {SphereIcon ? <SphereIcon width="9pt" height="9pt" /> : null}
      </span>
    </li>
  );
}

/**
 * Compact list of cards with a box to tick next to each one.
 *
 * Never visible on screen: it replaces the rest of the page when printing.
 * Expects the current product to be the first of each card's `ProductCards`.
 */
export function PrintChecklist({
  product,
  cards,
}: {
  product: Product;
  cards: Card[];
}) {
  const totalQuantity = cards.reduce(
    (acc, card) => acc + card.ProductCards[0].Quantity,
    0,
  );

  return (
    <Box
      display="none"
      _print={{ display: "block" }}
      color="black"
      fontSize="8pt"
      lineHeight="1.3"
      fontVariantNumeric="tabular-nums"
      css={{
        "& h1": {
          display: "flex",
          alignItems: "center",
          gap: "6pt",
          fontSize: "16pt",
          fontWeight: "bold",
        },
        "& .product-icon": { flexShrink: 0 },
        "& li .product-icon": { alignSelf: "flex-start", marginTop: "1pt" },
        "& ul": { columnCount: 2, columnGap: "24pt", marginTop: "8pt" },
        "& li": {
          display: "flex",
          alignItems: "baseline",
          gap: "4pt",
          padding: "1pt 0",
          breakInside: "avoid",
        },
        "& .box": {
          flexShrink: 0,
          width: "7pt",
          height: "7pt",
          border: "1px solid black",
        },
        "& .number": { flexShrink: 0, minWidth: "16pt" },
        "& .quantity": { flexShrink: 0, color: "#444" },
        "& .title": { flexGrow: 1 },
        "& .type": { flexShrink: 0, color: "#444", fontSize: "7pt" },
        "& .type svg": {
          display: "inline-block",
          verticalAlign: "text-bottom",
          marginLeft: "3pt",
        },
      }}
    >
      <h1>
        <ProductIcon product={product} size="18pt" />
        {product.Name}
      </h1>
      <p>
        {config.gameName} · {product.Code} · {cards.length} different cards,{" "}
        {totalQuantity} in total
      </p>
      <ul>
        {cards.map((card) => (
          <ChecklistRow
            key={`${card.Slug}-${card.ProductCards[0].Number}`}
            product={product}
            card={card}
          />
        ))}
      </ul>
    </Box>
  );
}

export default PrintChecklist;
