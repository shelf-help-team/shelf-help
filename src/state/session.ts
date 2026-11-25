/**
 * Shelf Help - Session State
 *
 * Records whether the user chose "Continue as Guest" on Welcome,
 * so a guest can later be converted into an account without
 * losing their pantry.
 *
 * Real authentication will replace this once the back end is chosen.
 */

let isGuest = false;

export const sessionStore = {
  /**
   * Whether the current session is a guest session.
   */
  isGuest(): boolean {
    return isGuest;
  },

  /**
   * Starts onboarding as a guest or as a new account.
   */
  setGuest(guest: boolean): void {
    isGuest = guest;
  },
};
