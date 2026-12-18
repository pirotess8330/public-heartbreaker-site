const inquiry = document.querySelector('#rental-inquiry');
const tour = inquiry.elements.namedItem('Private tour');
if (new URLSearchParams(location.search).get('tour') === '1') tour.value = 'Yes';

inquiry.addEventListener('submit', (event) => {
  event.preventDefault();
  const details = Array.from(new FormData(inquiry), ([label, value]) =>
    value.trim() ? label + ': ' + value.trim() : null
  ).filter(Boolean).join('\r\n');
  const link = document.querySelector('#inquiry-email-draft');
  const subject = tour.value === 'Yes'
    ? 'Heartbreaker workspace rental and private tour'
    : 'Heartbreaker workspace rental inquiry';
  link.href = 'mailto:heartbreakerspokane@gmail.com?subject=' + encodeURIComponent(subject)
    + '&body=' + encodeURIComponent(details);
  link.hidden = false;
  document.querySelector('#inquiry-status').textContent =
    'Your draft is ready. Send it from your email app, or use the draft link below to reopen it.';
  link.click();
});

inquiry.hidden = false;
