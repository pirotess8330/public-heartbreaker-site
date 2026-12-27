// Change these values when a room is taken or the Facebook event goes live.
// Use null for roomCount if availability needs to be confirmed first.
const campaign = {
  roomCount: 4,
  showOpenHouse: true,
  openHouseEnds: '2027-01-16T16:00:00-08:00',
  facebookEvent: '',
};

const openHouseEnded = Date.now() >= Date.parse(campaign.openHouseEnds);
const openHouseActive = campaign.showOpenHouse && !openHouseEnded;
for (const promotion of document.querySelectorAll('[data-open-house-promotion]')) {
  promotion.hidden = !openHouseActive;
}
for (const fallback of document.querySelectorAll('[data-open-house-fallback]')) {
  fallback.hidden = openHouseActive;
}
for (const action of document.querySelectorAll('[data-open-house-action]')) {
  action.hidden = !openHouseActive;
}
for (const notice of document.querySelectorAll('[data-open-house-ended]')) {
  if (openHouseEnded) {
    notice.textContent = "The open house has ended. You can still contact us about availability or request a private tour.";
    notice.hidden = false;
  }
}

for (const availability of document.querySelectorAll('[data-rental-availability]')) {
  const count = campaign.roomCount;
  availability.textContent = count === 0
    ? 'All rooms are currently taken. Contact us about future availability.'
    : count === null
      ? 'Contact us for current room availability. We review inquiries on a rolling basis.'
      : count === 1
        ? 'One room is currently available. We review applications on a rolling basis.'
        : count + ' rooms are currently available, with shared and private configurations possible. We review applications on a rolling basis.';
}

if (campaign.facebookEvent && openHouseActive) {
  for (const link of document.querySelectorAll('[data-facebook-event]')) {
    link.href = campaign.facebookEvent;
    link.hidden = false;
  }
}
