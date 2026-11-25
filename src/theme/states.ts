// Interaction states. The designs don't specify pressed or disabled
// styles yet, so these are placeholders until the design owner does.

export const states = {
  pressedOpacity: 0.7,
  disabledOpacity: 0.4,
} as const;

/**
 * Opacity for a Pressable given its pressed and disabled state.
 */
export function pressOpacity(pressed: boolean, disabled = false): number {
  if (disabled) return states.disabledOpacity;
  return pressed ? states.pressedOpacity : 1;
}
