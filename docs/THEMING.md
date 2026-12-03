# Nu-Tab appearance system — planned direction

This is a design direction, not a claim that the theme editor exists yet.

## Borrow the skin architecture from Desktop Time Machine

Desktop Time Machine separates a shared desktop engine from interchangeable operating-system skins. Nu-Tab can use the same principle at a smaller scale:

- **Keep the dashboard engine stable:** widgets, clocks, search, transport monitor, GitHub workspace, AI Hub, keyboard shortcuts and saved data keep working regardless of appearance.
- **Make appearance a skin:** a named preset supplies design tokens and optional background treatments. It must not replace or fork widget markup or application logic.
- **Allow fine tuning over a preset:** users can start from a skin, then override selected settings without losing the preset identity.

## Proposed customization layers

1. **Skin presets:** Nu-Tab Default, Midnight, Aurora, Glass, Paper, CRT / Retro and a few carefully art-directed alternatives.
2. **Colour studio:** accent hue, secondary accent, saturation, contrast, surface tint, text brightness and border strength. Keep the existing colour-fine-tune behaviour consistent with all widgets.
3. **Surfaces:** glass strength, blur, transparency, border treatment, corner radius and shadow intensity.
4. **Backgrounds:** still image, gradient, animated ambient scene and optional per-skin background presets. Motion must be genuinely animated, with a reduced-motion option.
5. **Typography:** font family, weight and interface scale.
6. **Layout density:** spacing and tile proportions only where the layout can adapt without breaking the established Bento geometry.

## Technical shape

- Define one THEME_PRESETS registry with stable IDs, labels and token values.
- Apply the active preset through CSS custom properties on the root element; widgets consume tokens instead of hard-coded theme colours.
- Persist the selected preset and user overrides separately in the existing local configuration.
- Resolve appearance as preset tokens plus user overrides; changing presets resets or explicitly carries forward overrides with a clear choice.
- Keep wallpaper/background rendering as a separate layer from the UI skin, so a user can combine a visual skin with a different background.
- Add a live preview and a one-click reset to the selected preset.
- Include keyboard focus, readable contrast and prefers-reduced-motion in every preset.

## Suggested editor experience

A compact **Appearance Studio** opened from settings, not another permanent dashboard panel. It should show a live preview, a small preset gallery, then expandable controls for Colour, Surfaces, Background, Typography and Layout. Save changes immediately with Undo / Reset available.

## Guardrails

- Theme changes must never alter widget functionality, data, integrations or provider credentials.
- No theme should force a different dashboard layout or change Bento tile sizing unexpectedly.
- Background animation should pause or reduce work when hidden and respect reduced-motion preferences.
- Keep the first release to built-in presets and fine tuning. A community skin import/export format can come later after the token contract is stable.
