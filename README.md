# ui lab

A collection of UI components, page sections, landing pages and app screens, built one at a time. Each one is small, self-contained and meant to be read and borrowed.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## How it is organised

```
lab/
  components/   small pieces: buttons, toggles, inputs, cards
  blocks/       page sections: hero, pricing, footer
  landing/      full landing pages
  screens/      app screens: dashboard, settings, onboarding
```

Every item lives in its own folder, named with a number and a short name, for example `lab/components/001-palette-saved/`. Numbers run across all categories.

Items only depend on React and Motion, and never import from each other or from the gallery. To use one, copy its folder into your project.

The gallery itself lives in `app/` and `site/`.

## License

MIT
