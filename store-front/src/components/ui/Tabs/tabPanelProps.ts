/** The ids that tie a tab to its panel. Spread on the panel: <div {...tabPanelProps('auth', 'signin')}>. */
export const tabPanelProps = (idPrefix: string, value: string) => ({
  id: `${idPrefix}-panel-${value}`,
  role: 'tabpanel' as const,
  'aria-labelledby': `${idPrefix}-tab-${value}`,
  tabIndex: 0,
});
