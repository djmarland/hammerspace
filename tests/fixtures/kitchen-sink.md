[TOC]

Every feature the Markdown renderer supports, for HTML validation tests.

# Heading level one

## Heading level two

### Heading level three

#### Heading level four

##### Heading level five

###### Heading level six

## Admonitions

::: info Info with a title
An info box with **bold** and `inline code`.
:::

::: note
A note without a title.
:::

::: success Success
It worked.
:::

::: tip
A tip without a title.
:::

::: warning Warning with a [link](https://example.com)
Careful now.

- A list
- inside an admonition
  :::

::: error
An error without a title.
:::

::: danger Danger
Danger body.
:::

::: caution
A caution without a title.
:::

## Code

```ts
const greeting: string = "<hello>";
console.log(greeting);
```

```
Plain fenced block with no language.
```

Some `inline code` in a paragraph.

## Tables

| Left | Centre | Right |
| :--- | :----: | ----: |
| a    |   b    |     c |
| `d`  | **e**  |   _f_ |

## Task lists

- [x] Done
- [ ] Not done

1. First
2. Second
   - Nested

> A blockquote with _emphasis_.

---

## Images

![Optimised image](https://assets.hammerspace.co.uk/uploaded/example.jpg "An optimised image")

![Unoptimised image](https://example.com/picture.png)

## Links

An [external link](https://example.com), an [internal link](/posts), an
autolink <https://example.com/auto> and a [heading link](#h-tables).

## Inline HTML

Text with <abbr title="HyperText Markup Language">HTML</abbr>, <kbd>Ctrl</kbd>
and <mark>highlighted</mark> words.

<details>
<summary>Raw HTML block</summary>

Markdown inside raw HTML.

</details>
