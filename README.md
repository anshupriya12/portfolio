# Anshu Priya — Portfolio

A single-page portfolio for an AI/ML engineer and software developer, art-directed as a scientific atlas: Pearl Clean (`#F5F3EE`) paper, ink and one cobalt
accent. The hero is a live kernel classifier whose decision boundary is contoured in real time; each project and
research entry has its own small instrument figure.

**Live:** https://anshu.xenonmedia.in/portfolio/

## Stack

Plain HTML, CSS and vanilla JavaScript — no build step, no framework, no runtime dependencies.

| Path | What |
| --- | --- |
| `index.html` | the whole site (semantic sections, JSON-LD, Open Graph) |
| `css/site.css` | design system (tokens, layout, components, motion) |
| `js/field.js` | hero / contact artwork: marching-squares contours of a kernel classifier on `<canvas>` |
| `js/figures.js` | canvas + SVG figures (retrieval, sensor stream, SAR fusion, network) |
| `js/site.js` | nav, reveals, counters, filters, controls |
| `fonts/` | self-hosted Instrument Serif, Geist, Geist Mono (OFL) |
| `DESIGN.md` | the three explored directions, the decision and the design system |
| `about.html` … `connect.html` | tiny redirects so old links keep working |

## Run locally

```
python -m http.server 5173
```

then open http://localhost:5173.

All content comes from `resume.pdf` and the previous site; nothing is invented. Figures labelled "schematic" illustrate the
documented approach and are not data. Motion respects `prefers-reduced-motion`; the hero artwork also has a Pause control.
