# theresonly12notes.com

The public files for theresonly12notes.com: pages, header, footer, images and the loader that Squarespace runs. Pushing to `main` updates the site within about a minute.

- Squarespace › Code Injection › Header holds the two lines in `squarespace/code-injection-header.html`.
- Each page's Code Block holds `<div data-t12></div>` (`squarespace/code-block.html`).
- `t12.js` adds `parts/header.html`, the page's file from `pages/` (see `ROUTES`), and `parts/footer.html`, from the newest commit on `main`.
- Images are in `images/` and are named in `T12_IMAGES` in `parts/header.html`.

To add a page: add `pages/<name>.html` (named after the page's address; `ROUTES` in `t12.js` is only for addresses that differ from the file name), push, then add a Squarespace page with the URL slug `<name>` and one Code Block holding `<div data-t12></div>`.
