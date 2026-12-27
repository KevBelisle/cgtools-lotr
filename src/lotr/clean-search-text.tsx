/**
 * Clean the text typed in a search the same way as the Search_* columns of the
 * database. Keep the rules the same as in scripts/update-search-columns.mjs.
 */

/** For Search_Text and Search_FlavorText: no accents or quotes, plain dashes. */
export function cleanSearchText(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\p{Mn}'"‘’“”]/gu, "")
    .replace(/[–—]/g, "-")
    .replace(/…/g, "...")
    .replace(/\t/g, " ");
}

/** For Search_Title, which also leaves out periods: "Mr Underhill". */
export function cleanSearchTitle(title: string) {
  // The router reads "?query=12" in a link as a number
  return cleanSearchText(String(title)).replace(/\./g, "");
}
