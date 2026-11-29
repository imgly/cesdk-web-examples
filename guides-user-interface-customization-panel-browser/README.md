# CE.SDK Guide: Panel Customization (Browser)

This example demonstrates how to use CE.SDK's Panel API to customize the user interface panels.

## Features Demonstrated

- **Opening and Closing Panels**: Show panels, open one from another, and close them
- **Panel Sides**: Set the side a panel docks on, and move or resize it from code
- **Panel Rules**: Pin a panel, keep it open, or let it overlay the canvas
- **Panel State Checking**: Check which panels are open and which one is on top
- **Panel Payloads**: Pass data to panels (like asset library entries)
- **Saving the Arrangement**: Save where users moved panels and restore it later

## Getting Started

### Prerequisites

- Node.js 22 or higher
- npm or pnpm

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

### Build

```bash
npm run build
```

### Type Checking

```bash
npm run check:syntax
```

### Linting

```bash
npm run check:lint
```

## Code Structure

- **`index.ts`** - Minimal CE.SDK initialization
- **`browser.ts`** - Main plugin with panel customization examples
- **`utils.ts`** - Grid layout utilities

## Key Concepts

### Panel IDs

CE.SDK provides several built-in panels:

- `ly.img.panel.inspector` - Block inspector panel
- `ly.img.panel.assetLibrary` - Asset library
- `ly.img.panel.replace` - Replace panel; it swaps the content of the block in its payload `{ block }`
- `ly.img.panel.color` - Color panel for one color of a block
- `ly.img.panel.settings` - Settings panel

### Panel API Methods

- `cesdk.panels.open(id, options?)` - Show a panel, optionally as a detail of a parent panel (`parent`) or next to the panels in its slot (`replace: false`)
- `cesdk.panels.close(idOrPattern, options?)` - Close a panel, or every closable panel with `'*'`, optionally only those in a slot or under a parent
- `cesdk.panels.configure(idOrPattern, settings)` - Set how a panel behaves, including the slot it opens in, its size and whether it floats
- `cesdk.panels.getState(id)` - Read a panel's `status` (`'closed'`, `'hidden'` or `'visible'`), `payload`, `slot` and `parent`
- `cesdk.panels.list(filter?)` - List the ids of panels, filtered by status, slot or parent
- `cesdk.panels.onChange(listener)` - Get notified when a panel opens, closes or changes
- `cesdk.panels.getArrangement()` and `cesdk.panels.setArrangement(saved)` - Save and restore what users arranged

## Learn More

- [CE.SDK Documentation](https://img.ly/docs/cesdk/)
- [Panel Customization Guide](https://img.ly/docs/cesdk/guides/user-interface/customization/panel/)
- [Disable or Enable Features](https://img.ly/docs/cesdk/js/user-interface/customization/disable-or-enable-f058e2/)

## License

This example is part of the CE.SDK examples collection.
