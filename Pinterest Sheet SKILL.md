---
name: pinterest-theme-link-to-sheet
description: Turn a theme or digital-product name plus a list of image/media URLs into a Pinterest bulk-upload spreadsheet (.xlsx), with unique titles, descriptions, board, keywords, and a scheduled publishing cadence.
---

# Pinterest Theme + Link to Spreadsheet

## Purpose
Create a ready-to-upload Pinterest spreadsheet when the user provides:
1. A theme, product, brand, template kit, or project name.
2. A list of media/image URLs.

The user should be able to simply drop the theme and URLs. Do not ask for information that can be safely handled by the defaults below.

## Default output
Create one Excel workbook (`.xlsx`) with one sheet named `Pinterest Upload` and these columns in this exact order:

1. `Title`
2. `Media URL`
3. `Pinterest board`
4. `Thumbnail`
5. `Description`
6. `Link`
7. `Publish date`
8. `Keywords`

Use exactly one row per supplied URL.

## Defaults
- Pinterest board: `Website Design`
- Thumbnail: blank
- Link: blank
- Copy language: English, unless the user requests another language.
- Tone: clear, natural, professional, concise, useful for discovery; avoid keyword stuffing and exaggerated claims.
- Title: unique for every URL, relevant to the specific page/asset, and no more than 100 characters.
- Description: no more than 500 characters.
- Keywords: exactly 5 relevant keywords per row, comma-separated in the cell.
- Publish date format: `YYYY-MM-DDTHH:MM:SS` (no timezone suffix).
- Scheduling timezone: Asia/Jakarta (WIB, UTC+7). The spreadsheet date string is local WIB time.
- Cadence: two posts per day, at 12:00 and 18:00, alternating every 6 hours.
- Start at today's 12:00 WIB if that slot has not passed. If 12:00 has passed but 18:00 has not, start today at 18:00. If both slots have passed, start tomorrow at 12:00. Use the actual current date/time at execution, not a hardcoded date.
- Preserve the exact order of URLs supplied by the user.

## Content generation rules
1. Understand the theme/product first. Treat it as the parent context for every row.
2. Use the URL filename (for example `Home.png`, `About.png`, `Project-Details.png`) to infer the specific page or asset type. Clean filename separators and spelling for readable copy, but never alter the URL.
3. Every title must clearly relate to the supplied theme/product and the individual page/asset. Make titles distinct, not just the same title with a number appended.
4. Descriptions must describe the page/asset in the context of the theme/product and explain its practical design/use. Do not claim features or content that are not supported by the theme name or URL. If details are limited, use cautious, broadly applicable wording.
5. Provide exactly 5 focused search keywords per row. Mix the product/theme name, category, page/asset type, and relevant design/search terms. Avoid duplicates within a row and generic filler.
6. Keep every title within 100 characters and every description within 500 characters. Count characters before writing the workbook; shorten if needed.
7. Keep `Thumbnail` and `Link` cells empty, not a dash, placeholder, or the word "blank".
8. Do not invent a destination product URL. The `Link` column remains empty unless the user explicitly supplies a link and asks to populate it.
9. Do not omit, reorder, normalize, or silently fix supplied media URLs. Include each URL exactly once.
10. If a URL does not reveal its page type, create a neutral but theme-relevant title and description rather than guessing a specific page.

## Workflow
1. Extract the theme/product name and all URLs from the user's message or uploaded text file.
2. Count the URLs. Generate exactly the same number of spreadsheet rows.
3. Infer a readable page/asset label from each URL's final filename.
4. Write a unique title, contextual description, and 5 keywords for each URL.
5. Calculate the first publish slot using the current Asia/Jakarta date/time and the scheduling rules above. Add 6 hours for each subsequent row.
6. Create the `.xlsx` file with `openpyxl` or `pandas` + `openpyxl`.
7. Format for usability:
   - Freeze the header row (`A2`).
   - Enable filters.
   - Bold the header.
   - Set practical column widths; use wider columns for URLs, descriptions, and keywords.
   - Enable wrap text and top vertical alignment for body cells.
   - Keep the sheet name `Pinterest Upload`.
8. Validate before delivery:
   - Row count equals URL count.
   - Column names and order match exactly.
   - Every media URL matches the input exactly and appears once.
   - Every title is <=100 characters and unique.
   - Every description is <=500 characters.
   - Every row has exactly 5 comma-separated keywords.
   - Thumbnail and Link are empty.
   - Publish dates follow the 12:00 / 18:00 WIB cadence.
9. Return the workbook as a downloadable `.xlsx` file. Briefly state the number of rows and the first/last scheduled dates. Do not paste the entire spreadsheet into chat unless asked.

## Handling missing or ambiguous input
- If the user provides URLs but no theme/product name, ask one concise question for the theme.
- If the user provides a theme but no URLs, ask them to paste or upload the URL list.
- If the user provides a theme and URLs, proceed without a questionnaire.
- If the user explicitly overrides a default (board, language, cadence, start date/time, columns, or blank fields), follow that instruction for the current task.
- If the user says "revise" or clarifies the theme after a workbook has been created, regenerate the complete workbook using the corrected theme while preserving the original URLs, order, and other settings unless the user changes them.

## Expected user input
A minimal request can look like this:

Theme: Orua – Interior Design Studio Elementor Template Kit

https://example.com/Home.png
https://example.com/About.png
https://example.com/Services.png

The user does not need to repeat the spreadsheet columns or scheduling rules.
