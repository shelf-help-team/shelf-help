/**
 * Multi-select state for the onboarding grids, where a "none" option
 * ("No Preferences", "No food allergies") clears every other choice
 * and picking any other option clears "none".
 */

import { useState } from 'react';

export interface OptionSelection<T> {
  selected: T[];
  none: boolean;
  isSelected: (value: T) => boolean;
  toggle: (value: T) => void;
  toggleNone: () => void;
}

export function useOptionSelection<T>(initial: readonly T[] = []): OptionSelection<T> {
  const [selected, setSelected] = useState<T[]>([...initial]);
  const [none, setNone] = useState(false);

  return {
    selected,
    none,
    isSelected: (value) => selected.includes(value),
    toggle: (value) => {
      setNone(false);
      setSelected((current) =>
        current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
      );
    },
    toggleNone: () => {
      setSelected([]);
      setNone((current) => !current);
    },
  };
}
