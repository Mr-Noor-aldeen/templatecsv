# Build a blank CSV template from a list of headers

> Part of a set of small tools for spreadsheet files: https://mr-noor-aldeen.github.io/csv-tools/

An import asks for sixteen named columns, in a set order, and refuses the file otherwise. Typing them by hand gets a space or a capital wrong, and copying a filled example means deleting rows one by one.

https://mr-noor-aldeen.github.io/templatecsv/

## What it does

- Takes headers one per line, or all on one line separated by commas, semicolons or tabs.
- Or takes the header row out of an existing file you paste or drop, and throws the data away.
- Writes a blank file with those columns in that order: header row only, nothing under it.
- Writes it the way the system wants: comma, semicolon, tab or pipe, CRLF line ends, and a byte order mark so Excel reads accents correctly (both switchable).
- Renames a repeated header (`email`, `email 2`) and says it did, because a repeated column name breaks most importers.
- Drops empty headers, trims spaces around names, and keeps capitals as typed.
- Adds one row of example values under the headers if you supply them, lined up by position.

## What it does not do

It does not know what any particular system expects, validate the column names against a schema, or fill in data. It writes the shape, not the content.

## Runs offline

One page, two scripts, no dependencies, no network calls. Open `index.html` from disk and it works.

## Checks

```
node test.js
```

Thirty checks: headers one per line, one comma line, one semicolon line, blank lines skipped, trailing commas dropped, spaces trimmed, empty headers dropped, no headers refused, header-only output, an example row, an empty example row ignored, examples lined up by position, a repeated header renamed and reported, order kept, capitals kept, the count, the byte order mark and turning it off, semicolon and tab output, a header containing the separator quoted, every field quoted, CRLF line ends, headers lifted from a file, from a semicolon file, a quoted header with a comma, an empty file, and a round trip through the parser.
