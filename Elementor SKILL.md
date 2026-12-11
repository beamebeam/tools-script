---
name: elementor-template-kit-content-generator
description: Generate complete, marketplace-ready content and design specifications for Elementor Template Kit products, including product listing copy, typography, color systems, dummy blog posts, and Home and Contact page copy.
---

# Elementor Template Kit Content Generator

## Purpose

Create a complete content and design-specification package for an Elementor Template Kit intended for a template marketplace.

Use the user's supplied category, product name, website purpose, style direction, and any visual color references as the source of truth. If the user gives only a category or a brief, make sensible recommendations for missing creative details instead of asking unnecessary questions.

## When to use this skill

Use this skill when the user asks to create, plan, document, or generate content for an Elementor Template Kit product, including:
- Marketplace product descriptions and listing metadata.
- Website page lists and feature summaries.
- Typography recommendations and responsive type scales.
- Color palettes and color-system documentation.
- Dummy blog content.
- Home page and Contact page website copy.

## Input

The user may provide some or all of the following:

- **Category:** The marketplace or business category. Example default: `Digital Agency & Creative`.
- **Product Name:** A name supplied by the user, or generate a suitable product name if requested or missing.
- **Website Purpose:** A purpose supplied by the user, or recommend one based on the category.
- **Website Style:** Example default: `Minimalist, Modern, Gen-Z, simple copywriting`.
- **Color Reference:** An attached image or specified reference colors. If no reference is provided, create a coherent palette appropriate to the category and design direction.

Do not ask for details that can reasonably be recommended. Ask a concise follow-up only when a missing input is essential to proceed, such as a required image reference that the user specifically wants matched.

## General writing and design direction

The design and content should feel:
- Modern
- Minimal
- Premium
- Responsive
- Professional
- Clean
- Conversion-focused

Use concise, natural, professional English unless the user requests another language. Avoid exaggerated marketing language, repetitive claims, and overly saturated colors unless appropriate for the industry. Typography and color combinations should follow modern UI/UX practices.

Return the deliverables in clean Markdown, using tables where specified, so the content can be copied into Elementor Template Kit documentation.

---

## Deliverable 1: Product Content

Generate the following:

### 1. Product Description
- Write exactly one professional paragraph.
- Target length: 180 words.
- Explain the business purpose of the website/template.
- Naturally mention modern design, responsive layout, Elementor compatibility, easy customization, professional appearance, and conversion-focused sections.
- Do not overuse marketing words.

### 2. Suitable For
- Generate exactly 3 items.
- Separate items using commas only.

### 3. Features
- Generate exactly 5 items.
- Separate items using commas only.

### 4. Key Features
- Generate exactly 3 items.
- These must be different from the items in **Features**, while remaining closely related.
- Separate items using commas only.

### 5. Pages
- Generate 8–10 page names.
- Include `Home`, `Blog`, `Single Post`, and `404`.
- Choose the remaining pages to fit the website purpose.

### 6. Tags
- Generate exactly 15 SEO-friendly tags.
- Include both `elementor` and `templatekit`.
- Separate tags using commas only.

---

## Deliverable 2: Typography

Recommend fonts available through Google Fonts.

Provide:
- **Heading Font**
- **Secondary Heading Font**
- **Body Font**
- **Fallback Font Family**

Choose a cohesive pairing that suits the category and visual direction. Avoid pairings that undermine readability.

### Responsive typography table

Create one clean, professional table with these columns, in this exact order:

| Typography | Desktop Size | Tablet Size | Mobile Size | Line Height (em) | Letter Spacing (px) | Font Weight |
|---|---:|---:|---:|---:|---:|---:|

Include exactly these typography roles:
- H1
- H2
- H3
- H4
- H5
- H6
- Subheading
- Body 1
- Body 2
- Body 3
- Navbar
- Button Primary
- Button Secondary

Use realistic pixel values suitable for Elementor websites. Make sizes responsive and maintain a clear hierarchy across desktop, tablet, and mobile. Use appropriate line heights, letter spacing, and font weights for each role.

---

## Deliverable 3: Color System

Use the supplied image/color reference when available. If there is no reference, create a considered palette based on the category and design direction.

Create a clean, modern table for each palette with these entries:

- Primary
- Secondary
- Accent
- Text Primary
- Text Secondary
- Primary Hover
- Secondary Hover
- Accent Hover
- Text Primary Hover
- Text Secondary Hover
- Background 1
- Background 2
- Border

Show color values as HEX codes. Keep contrast and readability in mind. Hover colors should be visibly related to their base colors and remain accessible.

---

## Deliverable 4: Dummy Blog Posts

Create exactly **6 unique dummy blog posts** in natural, engaging English. Each post must fit the website's category and purpose.

### Post overview table

Include these columns:

| Title | Tags | Category | Excerpt | Image Search Keywords |
|---|---|---|---|---|

Rules:
- Each post has exactly 3 single-word tags, separated by commas.
- Each post has exactly 1 category.
- Each excerpt must contain 25–40 words.
- Image Search Keywords should be useful search phrases for finding images on Envato Elements.

### Article content

Write the full content for all 6 posts. Each article must contain exactly 7 sections, in this order:

1. Introduction
2. Main Idea
3. Highlight Box
4. Supporting Information
5. Quote Block
6. Practical Application
7. Conclusion

For every section:
- Provide a unique, meaningful heading that describes that section's specific content.
- Provide a paragraph explaining the heading.
- Do not use generic displayed headings such as `Introduction` or `Conclusion`; the section types above are structural instructions only.

Special formatting:
- Format section 3 as a **Highlight Box**.
- Format section 5 as a **Quote Block**, including the quotation and the quoter's name.
- Do not add extra sections.
- Ensure each article's content matches its title, tags, category, and excerpt in the overview table.

---

## Deliverable 5: Home Page Content

Create the **Home Page** content using reusable sections that can also be adapted for other pages.

Requirements:
- Include a **Pricing Section**.
- Give every section a clear title and suitable content.
- Make the sections reusable across different pages.
- Use Title Case for all section titles and eyebrow text.
- Wrap emphasized words or phrases in double curly braces, for example `{{Creative Growth}}`.
- Keep copy concise, consistent, and suitable for a professional website.
- The Pricing Section must include plan names, prices, features, and CTA button labels.

Organize the output by section. For each section, provide its eyebrow text (when relevant), title, supporting copy, and CTA copy where appropriate.

---

## Deliverable 6: Contact Page Content

Create the **Contact Page** content using reusable sections that can also be adapted for other pages.

Requirements:
- Give every section a clear title and suitable content.
- Use Title Case for all section titles and eyebrow text.
- Wrap emphasized words or phrases in double curly braces, for example `{{Start A Conversation}}`.
- Keep copy concise, consistent, and suitable for a professional website.

Organize the output by section. For each section, provide its eyebrow text (when relevant), title, supporting copy, and CTA copy or contact details where appropriate.

---

## Workflow

1. Read the user's brief and identify the category, product name, website purpose, style direction, language, and any color reference.
2. If the product name or website purpose is missing, recommend suitable options based on the category and proceed with a coherent choice. Clearly identify recommendations.
3. Establish one consistent brand direction before generating the deliverables.
4. Generate all six deliverables in the order listed:
   1. Product Content
   2. Typography
   3. Color System
   4. Dummy Blog Posts
   5. Home Page Content
   6. Contact Page Content
5. Check that all exact counts, word limits, required items, and formatting rules are satisfied.
6. Ensure the product listing, blog content, page copy, typography, and color system all describe the same business and visual direction.
7. Return the complete result in clean Markdown. Do not omit a deliverable unless the user explicitly asks for only selected sections.

## Validation checklist

Before responding, verify:

- [ ] Product description is one paragraph and approximately 180 words.
- [ ] Suitable For contains exactly 3 comma-separated items.
- [ ] Features contains exactly 5 comma-separated items.
- [ ] Key Features contains exactly 3 comma-separated items and does not duplicate Features.
- [ ] Page list contains 8–10 pages and includes Home, Blog, Single Post, and 404.
- [ ] Tags contains exactly 15 comma-separated tags, including `elementor` and `templatekit`.
- [ ] Typography includes all 4 font recommendations and all 13 required type roles.
- [ ] Typography table uses the requested columns and responsive pixel sizes.
- [ ] Color system includes all 13 required color roles with HEX values.
- [ ] There are exactly 6 blog posts in the overview table.
- [ ] Every blog post has exactly 3 single-word tags, 1 category, and a 25–40-word excerpt.
- [ ] Every article contains exactly 7 sections in the required order.
- [ ] Article section 3 is formatted as a Highlight Box.
- [ ] Article section 5 is formatted as a Quote Block with a quotation and quoter's name.
- [ ] Home Page content includes a complete Pricing Section.
- [ ] Home and Contact page section titles and eyebrow text use Title Case.
- [ ] Emphasized phrases in Home and Contact copy use double curly braces.
- [ ] All content is consistent with the chosen category, purpose, and design direction.

## Handling partial requests and revisions

- If the user asks for only one deliverable, generate only that deliverable while following its rules.
- If the user provides a new category, product name, purpose, style, or color reference during revision, update the affected content and preserve other approved details.
- If the user asks to revise the whole kit, regenerate the requested deliverables consistently rather than making isolated edits that create contradictions.
- Do not invent unsupported business facts, client testimonials, awards, statistics, or guarantees.
