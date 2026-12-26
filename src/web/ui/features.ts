/**
 * Features that are built but switched off. Turning one back on is this flag:
 * its routes, screens and backend stay in place while it's off.
 */
export const FEATURES = {
  /**
   * Pub crawls: the Crawls tab and its screens. Off for now (26/12/2026).
   * Phones have no Crawls tab, and their way in was a button in Explore's header,
   * which was removed (Explore has no header now): add a phone entry point
   * before turning this back on.
   */
  crawls: false,
};
