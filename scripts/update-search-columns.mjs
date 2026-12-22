/**
 * Regenerates the Search_* columns of cardSides from the printed text.
 *
 *   npm run update-search              update public/lotr_lcg.db
 *   npm run update-search -- --check   only list what is out of date
 *   npm run update-search -- other.db  use another database file
 *
 * Run it after any change to Title, Text or FlavorText. Needs Node 22.13+.
 */
import { DatabaseSync } from "node:sqlite";

const args = process.argv.slice(2);
const checkOnly = args.includes("--check");
const file = args.find((arg) => !arg.startsWith("--")) ?? "public/lotr_lcg.db";

/** No accents or quotes, plain dashes, and line breaks as a literal "\n". */
function searchText(text) {
  if (text === null) return null;
  return text
    .normalize("NFD")
    .replace(/[\p{Mn}'"‘’“”]/gu, "")
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/\t/g, " ")
    .replace(/\r?\n/g, " \\n");
}

/** Titles also leave out periods: "Mr Underhill". */
const searchTitle = (title) => searchText(title).replace(/\./g, "");

const db = new DatabaseSync(file, { readOnly: checkOnly });
const update = checkOnly
  ? null
  : db.prepare(
      `update cardSides
       set Search_Title = ?, Search_Text = ?, Search_FlavorText = ?
       where Slug = ?`,
    );

const sides = db
  .prepare(
    `select Slug, Title, Text, FlavorText,
            Search_Title, Search_Text, Search_FlavorText
     from cardSides`,
  )
  .all();

let changed = 0;
if (!checkOnly) db.exec("begin");
for (const side of sides) {
  const title = searchTitle(side.Title);
  const text = searchText(side.Text);
  const flavorText = searchText(side.FlavorText);

  if (
    title === side.Search_Title &&
    text === side.Search_Text &&
    flavorText === side.Search_FlavorText
  ) {
    continue;
  }

  changed++;
  if (checkOnly) console.log(side.Slug);
  else update.run(title, text, flavorText, side.Slug);
}
if (!checkOnly) db.exec("commit");
db.close();

console.log(
  `${changed} of ${sides.length} card sides ${checkOnly ? "out of date" : "updated"}`,
);
if (checkOnly && changed > 0) process.exitCode = 1;
