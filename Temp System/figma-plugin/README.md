# CoMax hi-fi prototype plugin

Turns the **CoMax Wireframes** Figma file into a high fidelity, clickable prototype in one run.

## Run it (Figma desktop app, about a minute)

1. Open the CoMax Wireframes file in the Figma desktop app.
2. Menu > Plugins > Development > **Import plugin from manifest…** and pick `figma-plugin/manifest.json`.
3. Menu > Plugins > Development > **CoMax hi-fi prototype**.
4. Wait for the "Done" message, then open the Screens page and press Play (top right).

Running it twice is safe. Before the first run, use File > Save to version history so you can roll back.

## What it changes

- **Colors:** brand palette in the `CoMax colors` variables.
- **Liquid glass:** frosted white cards, sidebars and sheets, plus a soft maroon and silver background on every screen.
- **Buttons:** primary buttons get a maroon gradient with a glow.
- **Icons:** the dashed placeholders become Lucide icons, the same set the app uses. They live in an `Icon` component set with a `Name` property.
- **Links:**
  - every sidebar item, phone tab, main button and list row opens its screen
  - sign in cards open each role's home
  - in the mobile screens, the QR opens scan mode and a tap closes it
- **Flows:** Sign in, Organizer, Judge, Participant, Coordinator, Public event page and Mobile.
- **Tidy ups:**
  - the sections are in order
  - the Screens page has a title
  - the Tab item labels are no longer cut off

## Fix or redo the links only

`links/` is a second, faster plugin that only does the click through links. Import `figma-plugin/links/manifest.json` the same way and run **CoMax prototype links**.

- It removes every link on the Screens page and builds them again from the app's routes.
- Then it opens a report: each link (screen, what you click, where it goes), plus the buttons left unlinked on purpose because they act on their own page, such as Save, Verify and Export.

If anything is skipped, the Done message says how many. The list is in Plugins > Development > Show/Hide console.
