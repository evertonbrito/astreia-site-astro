export const checkoutUrl = 'https://checkout.astreia.space/checkout';

// These are target months. The countdown uses the start of each window in UTC.
const monthLabel = new Intl.DateTimeFormat('en-US', {
  month: 'long', year: 'numeric', timeZone: 'UTC',
});

export const missions = ['2027-07', '2028-01', '2028-07', '2028-10'].map((month, index) => {
  const start = month + '-01T00:00:00Z';
  return {
    name: 'Mission ' + (index + 1),
    month,
    start,
    label: monthLabel.format(new Date(start)),
  };
});
